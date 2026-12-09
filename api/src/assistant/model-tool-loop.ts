import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { finalResponseSchema, FinalResponse, searchProductsSchema } from '../ai/schemas';
import { AIMessage as ModelMessage } from '../ai/ai.types';
import { CatalogService } from '../catalog/catalog.service';
import { ASSISTANT_EVENTS, ASSISTANT_MESSAGES, ASSISTANT_TOOL_NAMES, MAX_MODEL_ITERATIONS, SUPPORTED_ASSISTANT_TOOLS } from './assistant.constants';

export type ModelLoopUsage = {
  inputTokens: number;
  outputTokens: number;
  hasInputUsage: boolean;
  hasOutputUsage: boolean;
};

export type ModelLoopResult = {
  response: FinalResponse;
  toolCallsCount: number;
  usage: ModelLoopUsage;
};

export class ModelToolLoopError extends Error {
  constructor(
    readonly cause: unknown,
    readonly result: Pick<ModelLoopResult, 'toolCallsCount' | 'usage'>,
  ) {
    super(cause instanceof Error ? cause.message : String(cause));
  }
}

@Injectable()
export class ModelToolLoop {
  private readonly logger = new Logger(ModelToolLoop.name);

  constructor(
    private readonly ai: AiService,
    private readonly catalog: CatalogService,
  ) {}

  async run(messages: ModelMessage[], requestId: string): Promise<ModelLoopResult> {
    let toolCallsCount = 0;
    let inputTokens = 0;
    let outputTokens = 0;
    let hasInputUsage = false;
    let hasOutputUsage = false;

    try {
      for (let iteration = 0; iteration < MAX_MODEL_ITERATIONS; iteration++) {
        this.logger.debug(JSON.stringify({ event: ASSISTANT_EVENTS.modelRequest, requestId, iteration: iteration + 1 }));
        const response = await this.ai.respond({ messages, tools: [...SUPPORTED_ASSISTANT_TOOLS], signal: new AbortController().signal });
        toolCallsCount += response.toolCalls?.length ?? 0;
        if (response.usage?.inputTokens !== undefined) hasInputUsage = true;
        if (response.usage?.outputTokens !== undefined) hasOutputUsage = true;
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
            if (call.name !== ASSISTANT_TOOL_NAMES.searchProducts) throw new BadRequestException({ message: ASSISTANT_MESSAGES.unsupportedTool, requestId });
            const args = searchProductsSchema.safeParse(call.arguments);
            if (!args.success) {
              this.logger.warn(JSON.stringify({ event: ASSISTANT_EVENTS.invalidToolArguments, requestId, tool: call.name, issues: args.error.issues }));
              throw new BadRequestException({ message: ASSISTANT_MESSAGES.malformedToolArguments, requestId, issues: args.error.issues });
            }
            const products = await this.catalog.search(args.data);
            this.logger.debug(JSON.stringify({ event: ASSISTANT_EVENTS.toolSearchProducts, requestId, query: args.data.query, category: args.data.category, diet: args.data.diet, maxPrice: args.data.maxPrice, resultCount: products.length }));
            messages.push({ role: 'tool', toolCallId: call.id, content: JSON.stringify(products.map((product) => this.catalog.toSearchResult(product))) });
          }
          continue;
        }

        const parsed = finalResponseSchema.safeParse(response.final);
        if (!parsed.success) {
          this.logger.warn(JSON.stringify({ event: ASSISTANT_EVENTS.invalidResponse, requestId, issues: parsed.error.issues }));
          throw new BadRequestException({ message: ASSISTANT_MESSAGES.malformedResponse, requestId, issues: parsed.error.issues });
        }
        return {
          response: parsed.data,
          toolCallsCount,
          usage: { inputTokens, outputTokens, hasInputUsage, hasOutputUsage },
        };
      }
      throw new BadRequestException({ message: ASSISTANT_MESSAGES.iterationLimitReached, requestId });
    } catch (error) {
      throw new ModelToolLoopError(error, {
        toolCallsCount,
        usage: { inputTokens, outputTokens, hasInputUsage, hasOutputUsage },
      });
    }
  }
}
