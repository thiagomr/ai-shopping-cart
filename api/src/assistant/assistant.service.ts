import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { FinalResponse } from '../ai/schemas';
import { AIMessage } from '../ai/ai.types';
import { CatalogService } from '../catalog/catalog.service';
import { MetricsService } from '../metrics/metrics.service';
import { AssistantMessage } from './message.entity';
import { AssistantRun } from './assistant.entity';
import { ChatDto } from './chat.dto';
import { Conversation } from './conversation.entity';
import { calculateCost } from './pricing';
import { ModelLoopResult, ModelToolLoop, ModelToolLoopError } from './model-tool-loop';
import { RecommendationFinalizer } from './recommendation-finalizer';
import { ASSISTANT_EVENTS, DEFAULT_ASSISTANT_MODEL, SYSTEM_PROMPT } from './assistant.constants';

type ChatResponse = Omit<FinalResponse, 'recommendations'> & {
  recommendations: Array<FinalResponse['recommendations'][number] & { imageUrl: string }>;
  totals: { proposed: number; cart: number; budget?: number; withinBudget?: boolean };
  requestId: string;
};

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly model = process.env.OPENAI_MODEL ?? process.env.AI_MODEL ?? DEFAULT_ASSISTANT_MODEL;
  private readonly loop: ModelToolLoop;
  private readonly finalizer: RecommendationFinalizer;

  constructor(
    private readonly ai: AiService,
    private readonly catalog: CatalogService,
    @InjectRepository(AssistantRun) private readonly runs: Repository<AssistantRun>,
    private readonly metrics: MetricsService = new MetricsService(),
    @InjectRepository(Conversation) private readonly conversations?: Repository<Conversation>,
    @InjectRepository(AssistantMessage) private readonly messageRepository?: Repository<AssistantMessage>,
    @Optional() loop?: ModelToolLoop,
    @Optional() finalizer?: RecommendationFinalizer,
  ) {
    this.loop = loop ?? new ModelToolLoop(ai, catalog);
    this.finalizer = finalizer ?? new RecommendationFinalizer(catalog);
  }

  async chat(input: ChatDto): Promise<ChatResponse> {
    const requestId = randomUUID();
    const started = Date.now();
    this.logger.log(JSON.stringify({ event: ASSISTANT_EVENTS.requestStarted, requestId, cartId: input.cartId, conversationId: input.conversationId }));
    const messages: AIMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: input.message }];
    const conversation = await this.startConversation(input);
    let loopResult: ModelLoopResult = { response: undefined as never, toolCallsCount: 0, usage: { inputTokens: 0, outputTokens: 0, hasInputUsage: false, hasOutputUsage: false } };

    try {
      try {
        loopResult = await this.loop.run(messages, requestId);
      } catch (error) {
        if (error instanceof ModelToolLoopError) {
          loopResult = { response: undefined as never, ...error.result };
          throw error.cause;
        }
        throw error;
      }
      const finalized = await this.finalizer.finalize(loopResult.response);
      this.logFinalization(finalized, requestId);
      const cost = await this.saveRun({ requestId, loopResult, latencyMs: Date.now() - started });
      await this.saveMessage(conversation?.id, 'assistant', finalized.responseMessage);
      this.logger.log(JSON.stringify({ event: ASSISTANT_EVENTS.requestCompleted, requestId, latencyMs: Date.now() - started, toolCallsCount: loopResult.toolCallsCount, recommendationCount: finalized.recommendations.length }));
      this.recordMetrics('success', this.model, loopResult, cost);
      return {
        ...finalized.response,
        ...(finalized.noMatches ? { message: finalized.responseMessage, followUp: 'Try asking for specific products from the catalog.', clarification: true } : {}),
        ...(finalized.overBudget && !finalized.noMatches ? { message: finalized.responseMessage, followUp: 'Would you like me to search for cheaper alternatives?' } : {}),
        recommendations: finalized.recommendations,
        totals: finalized.totals,
        requestId,
      };
    } catch (error) {
      const cost = await this.saveRun({ requestId, loopResult, latencyMs: Date.now() - started, error: String(error) });
      this.recordMetrics('error', this.model, loopResult, cost);
      this.logger.error(JSON.stringify({ event: ASSISTANT_EVENTS.requestFailed, requestId, latencyMs: Date.now() - started, error: String(error) }));
      throw error;
    }
  }

  private async startConversation(input: ChatDto): Promise<{ id: string } | undefined> {
    const conversation = input.conversationId
      ? { id: input.conversationId }
      : await this.conversations?.save(this.conversations.create({ cartId: input.cartId }));
    await this.saveMessage(conversation?.id, 'user', input.message);
    return conversation;
  }

  private async saveMessage(conversationId: string | undefined, role: 'user' | 'assistant', content: string): Promise<void> {
    if (conversationId && this.messageRepository) {
      await this.messageRepository.save(this.messageRepository.create({ conversationId, role, content }));
    }
  }

  private async saveRun(input: { requestId: string; loopResult: ModelLoopResult; latencyMs: number; error?: string }) {
    const { usage } = input.loopResult;
    const cost = calculateCost(this.model, usage.hasInputUsage ? usage.inputTokens : undefined, usage.hasOutputUsage ? usage.outputTokens : undefined);
    await this.runs.save(this.runs.create({
      requestId: input.requestId,
      toolCallsCount: input.loopResult.toolCallsCount,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      latencyMs: input.latencyMs,
      model: this.model,
      error: input.error,
      costUsd: cost.costUsd === null ? null : cost.costUsd.toFixed(6),
      costStatus: cost.costStatus,
    }));
    return cost;
  }

  private logFinalization(finalized: Awaited<ReturnType<RecommendationFinalizer['finalize']>>, requestId: string): void {
    if (finalized.noMatches) this.logger.warn(JSON.stringify({ event: ASSISTANT_EVENTS.noValidRecommendations, requestId, rejectedCount: finalized.response.recommendations.length }));
    if (finalized.overBudget) this.logger.warn(JSON.stringify({ event: ASSISTANT_EVENTS.overBudget, requestId, proposed: finalized.totals.proposed, budget: finalized.response.budget }));
  }

  private recordMetrics(outcome: 'success' | 'error', model: string, loopResult: ModelLoopResult, cost: ReturnType<typeof calculateCost>): void {
    this.metrics.increment('ai_requests_total', { model, outcome });
    this.metrics.increment('ai_tokens_total', { model, direction: 'input' }, loopResult.usage.inputTokens);
    this.metrics.increment('ai_tokens_total', { model, direction: 'output' }, loopResult.usage.outputTokens);
    this.metrics.increment('ai_tool_calls_total', { model }, loopResult.toolCallsCount);
    if (cost.costUsd !== null) this.metrics.increment('ai_cost_usd_total', { model }, cost.costUsd);
  }
}
