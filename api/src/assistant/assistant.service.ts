import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CatalogService } from '../catalog/catalog.service';
import { AiService } from '../ai/ai.service';
import { finalResponseSchema, searchProductsSchema, FinalResponse } from '../ai/schemas';
import { AIMessage } from '../ai/ai.types';
import { AssistantRun } from './assistant.entity';
import { Conversation } from './conversation.entity';
import { AssistantMessage } from './message.entity';
import { ChatDto } from './chat.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { calculateCost } from './pricing';
import { MetricsService } from '../metrics/metrics.service';

type ChatResponse = Omit<FinalResponse, 'recommendations'> & {
  recommendations: Array<FinalResponse['recommendations'][number] & { imageUrl: string }>;
  totals: { proposed: number; cart: number; budget?: number; withinBudget?: boolean };
  requestId: string;
};

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    private readonly ai: AiService,
    private readonly catalog: CatalogService,
    @InjectRepository(AssistantRun) private readonly runs: Repository<AssistantRun>,
    private readonly metrics: MetricsService = new MetricsService(),
    @InjectRepository(Conversation) private readonly conversations?: Repository<Conversation>,
    @InjectRepository(AssistantMessage) private readonly messageRepository?: Repository<AssistantMessage>,
  ) {}

  async chat(input: ChatDto): Promise<ChatResponse> {
    const requestId = randomUUID();
    const started = Date.now();
    this.hasInputUsage = false;
    this.hasOutputUsage = false;
    this.logger.log(JSON.stringify({ event: 'assistant.request.started', requestId, cartId: input.cartId, conversationId: input.conversationId }));
    const messages: AIMessage[] = [{
      role: 'system',
      content: 'You are a grocery shopping assistant. Use search_products to find real in-stock catalog products and return JSON. Never mutate carts or invent products. When a user asks for a meal or dish, interpret it as a request for the individual ingredients needed to prepare it, not a ready-made meal or ingredient kit. Search for several sensible ingredient categories, then recommend the best valid results with quantities. For vegetarian tacos, search separately for corn tortillas, black beans, tomatoes, avocado, salsa, cheddar cheese, and lime rather than searching for a ready-made taco product. For a simple breakfast, search separately for eggs, bread, milk, butter, bananas, and oats. Do not set a category filter unless the user explicitly names a catalog category. If an exact item is unavailable, search for a reasonable available alternative and recommend it without asking permission. If the request includes enough information to shop, do not ask for clarification; report honestly if the budget cannot be met.',
    }, { role: 'user', content: input.message }];
    let toolCallsCount = 0;
    let inputTokens = 0;
    let outputTokens = 0;
    const conversation = input.conversationId
      ? { id: input.conversationId }
      : await this.conversations?.save(this.conversations.create({ cartId: input.cartId }));
    if (conversation && this.messageRepository) await this.messageRepository.save(this.messageRepository.create({ conversationId: conversation.id, role: 'user', content: input.message }));
    try {
      for (let iteration = 0; iteration < 5; iteration++) {
        this.logger.debug(JSON.stringify({ event: 'assistant.model.request', requestId, iteration: iteration + 1 }));
        const response = await this.ai.respond({ messages, tools: ['search_products'], signal: new AbortController().signal });
        toolCallsCount += response.toolCalls?.length ?? 0;
        if (response.usage?.inputTokens !== undefined) this.hasInputUsage = true;
        if (response.usage?.outputTokens !== undefined) this.hasOutputUsage = true;
        inputTokens += response.usage?.inputTokens ?? 0;
        outputTokens += response.usage?.outputTokens ?? 0;
        if (response.toolCalls?.length) {
          messages.push(...response.toolCalls.map((call) => ({
            role: 'assistant' as const,
            content: '',
            toolCallId: call.id,
            toolName: call.name,
            toolArguments: call.arguments,
          })));
          for (const call of response.toolCalls) {
            if (call.name !== 'search_products') throw new BadRequestException({ message: 'Unsupported assistant tool', requestId });
            const args = searchProductsSchema.safeParse(call.arguments);
            if (!args.success) {
              this.logger.warn(JSON.stringify({ event: 'assistant.tool.invalid_arguments', requestId, tool: call.name, issues: args.error.issues }));
              throw new BadRequestException({ message: 'Malformed search_products arguments', requestId, issues: args.error.issues });
            }
            const products = await this.catalog.search(args.data);
            this.logger.debug(JSON.stringify({ event: 'assistant.tool.search_products', requestId, query: args.data.query, category: args.data.category, diet: args.data.diet, maxPrice: args.data.maxPrice, resultCount: products.length }));
            messages.push({ role: 'tool', toolCallId: call.id, content: JSON.stringify(products.map((product) => this.catalog.toSearchResult(product))) });
          }
          continue;
        }
        const parsed = finalResponseSchema.safeParse(response.final);
        if (!parsed.success) {
          this.logger.warn(JSON.stringify({ event: 'assistant.response.invalid', requestId, issues: parsed.error.issues }));
          throw new BadRequestException({ message: 'Malformed assistant response', requestId, issues: parsed.error.issues });
        }
        const valid = [];
        for (const recommendation of parsed.data.recommendations) {
          try {
            const product = await this.catalog.findById(recommendation.productId);
            if (product.stock >= recommendation.quantity) valid.push({ ...recommendation, name: product.name, price: Number(product.price), imageUrl: product.imageUrl });
          } catch {
            continue;
          }
        }
        const proposed = Number(valid.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2));
        const totals = { proposed, cart: 0, ...(parsed.data.budget === undefined ? {} : { budget: parsed.data.budget, withinBudget: proposed <= parsed.data.budget }) };
        const noMatches = valid.length === 0 && (!parsed.data.clarification || parsed.data.recommendations.length > 0);
        const overBudget = parsed.data.budget !== undefined && proposed > parsed.data.budget;
        if (noMatches) {
          this.logger.warn(JSON.stringify({ event: 'assistant.response.no_valid_recommendations', requestId, rejectedCount: parsed.data.recommendations.length }));
        }
        if (overBudget) {
          this.logger.warn(JSON.stringify({ event: 'assistant.response.over_budget', requestId, proposed, budget: parsed.data.budget }));
        }
        const responseMessage = noMatches
          ? 'I could not find matching in-stock products in the catalog for that request.'
          : overBudget
            ? `The available in-stock products total $${proposed.toFixed(2)}, which is over your $${parsed.data.budget?.toFixed(2)} budget.`
            : parsed.data.message;
        await this.saveRun({ requestId, toolCallsCount, inputTokens, outputTokens, latencyMs: Date.now() - started, model: this.model });
        if (conversation && this.messageRepository) await this.messageRepository.save(this.messageRepository.create({ conversationId: conversation.id, role: 'assistant', content: responseMessage }));
        this.logger.log(JSON.stringify({ event: 'assistant.request.completed', requestId, latencyMs: Date.now() - started, toolCallsCount, recommendationCount: valid.length }));
        this.recordMetrics('success', this.model, inputTokens, outputTokens, toolCallsCount, this.lastCost);
        return {
          ...parsed.data,
          ...(noMatches ? {
            message: responseMessage,
            followUp: 'Try asking for specific products from the catalog.',
            clarification: true,
          } : {}),
          ...(overBudget && !noMatches ? { message: responseMessage, followUp: 'Would you like me to search for cheaper alternatives?' } : {}),
          recommendations: valid,
          totals,
          requestId,
        };
      }
      throw new BadRequestException({ message: 'Assistant iteration limit reached', requestId });
    } catch (error) {
      const cost = calculateCost(this.model, inputTokens || undefined, outputTokens || undefined);
      await this.saveRun({ requestId, toolCallsCount, inputTokens, outputTokens, latencyMs: Date.now() - started, model: this.model, error: String(error) });
      this.recordMetrics('error', this.model, inputTokens, outputTokens, toolCallsCount, cost);
      this.logger.error(JSON.stringify({ event: 'assistant.request.failed', requestId, latencyMs: Date.now() - started, error: String(error) }));
      throw error;
    }

  }

  private model = process.env.OPENAI_MODEL ?? process.env.AI_MODEL ?? 'configured-model';
  private hasInputUsage = false;
  private hasOutputUsage = false;
  private lastCost = calculateCost(this.model);

  private async saveRun(input: { requestId: string; toolCallsCount: number; inputTokens: number; outputTokens: number; latencyMs: number; model: string; error?: string }): Promise<void> {
    const cost = calculateCost(input.model, this.hasInputUsage ? input.inputTokens : undefined, this.hasOutputUsage ? input.outputTokens : undefined);
    this.lastCost = cost;
    await this.runs.save(this.runs.create({ ...input, costUsd: cost.costUsd === null ? null : cost.costUsd.toFixed(6), costStatus: cost.costStatus }));
  }

  private recordMetrics(outcome: 'success' | 'error', model: string, inputTokens: number, outputTokens: number, toolCalls: number, cost: ReturnType<typeof calculateCost>): void {
    this.metrics.increment('ai_requests_total', { model, outcome });
    this.metrics.increment('ai_tokens_total', { model, direction: 'input' }, inputTokens);
    this.metrics.increment('ai_tokens_total', { model, direction: 'output' }, outputTokens);
    this.metrics.increment('ai_tool_calls_total', { model }, toolCalls);
    if (cost.costUsd !== null) this.metrics.increment('ai_cost_usd_total', { model }, cost.costUsd);
  }
}
