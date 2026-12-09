export const AI_CLIENT = Symbol('AI_CLIENT');

export type ToolCall = { id: string; name: 'search_products'; arguments: unknown };
export type AIResponse = { toolCalls?: ToolCall[]; final?: unknown; usage?: { inputTokens?: number; outputTokens?: number } };
export type AIMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  toolName?: string;
  toolArguments?: unknown;
};

export interface ResponsesClient {
  respond(input: { messages: AIMessage[]; tools: string[]; signal: AbortSignal }): Promise<AIResponse>;
}
