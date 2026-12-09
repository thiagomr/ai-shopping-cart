import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { AIMessage, AIResponse, ResponsesClient } from './ai.types';

const finalResponseSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    message: { type: 'string' },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          productId: { type: 'string' },
          quantity: { type: 'integer', minimum: 1 },
          reason: { type: 'string' },
        },
        required: ['productId', 'quantity', 'reason'],
      },
    },
    budget: { type: ['number', 'null'] },
    followUp: { type: ['string', 'null'] },
    clarification: { type: 'boolean' },
  },
  required: ['message', 'recommendations', 'budget', 'followUp', 'clarification'],
} as const;

@Injectable()
export class OpenAiResponsesClient implements ResponsesClient {
  private client?: OpenAI;

  async respond(input: { messages: AIMessage[]; tools: string[]; signal: AbortSignal }): Promise<AIResponse> {
    const response = await this.getClient().responses.create({
      model: process.env.OPENAI_MODEL ?? 'gpt-4.1-mini',
      input: input.messages.map((message) => this.toInput(message)),
      tools: input.tools.map((name) => this.toTool(name)),
      text: { format: { type: 'json_schema', name: 'assistant_response', strict: true, schema: finalResponseSchema } },
      max_output_tokens: Number(process.env.AI_MAX_OUTPUT_TOKENS ?? 1000),
    }, { signal: input.signal });

    const toolCalls = response.output
      .filter((item) => item.type === 'function_call')
      .map((item) => ({ id: item.call_id, name: item.name as 'search_products', arguments: JSON.parse(item.arguments) as unknown }));
    const text = response.output_text.trim();
    return {
      ...(toolCalls.length ? { toolCalls } : {}),
      ...(text ? { final: JSON.parse(text) as unknown } : {}),
      usage: response.usage ? { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens } : undefined,
    };
  }

  private getClient(): OpenAI {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not configured');
    this.client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    return this.client;
  }

  private toInput(message: AIMessage) {
    if (message.role === 'tool') return { type: 'function_call_output' as const, call_id: message.toolCallId ?? '', output: message.content };
    if (message.role === 'assistant' && message.toolCallId && message.toolName) {
      return { type: 'function_call' as const, call_id: message.toolCallId, name: message.toolName, arguments: JSON.stringify(message.toolArguments) };
    }
    return { role: message.role, content: message.content };
  }

  private toTool(name: string) {
    if (name !== 'search_products') throw new Error(`Unsupported AI tool: ${name}`);
    return {
      type: 'function' as const,
      name,
      description: 'Search the grocery catalog for real products.',
      strict: true,
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string' },
          category: { type: ['string', 'null'] },
          diet: { type: ['array', 'null'], items: { type: 'string' } },
          maxPrice: { type: ['number', 'null'] },
          inStockOnly: { type: 'boolean' },
          limit: { type: 'integer', minimum: 1, maximum: 20 },
        },
        required: ['query', 'category', 'diet', 'maxPrice', 'inStockOnly', 'limit'],
      },
    };
  }
}
