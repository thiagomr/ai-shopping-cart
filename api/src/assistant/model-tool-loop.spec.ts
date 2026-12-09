import { BadRequestException } from '@nestjs/common';
import { AIMessage } from '../ai/ai.types';
import { ModelToolLoop } from './model-tool-loop';

describe('ModelToolLoop', () => {
  const product = { id: 'product-1', name: 'Beans', price: '3.50', stock: 10, imageUrl: 'beans.jpg' };
  const catalog = {
    search: jest.fn(async () => [product]),
    toSearchResult: jest.fn(() => product),
  };
  const messages = [{ role: 'user' as const, content: 'beans' }];

  beforeEach(() => jest.clearAllMocks());

  it('returns a final response with accumulated usage', async () => {
    const ai = {
      respond: jest.fn()
        .mockResolvedValueOnce({ usage: { inputTokens: 10, outputTokens: 2 }, final: { message: 'Beans', recommendations: [] } }),
    };
    const result = await new ModelToolLoop(ai as never, catalog as never).run([...messages], 'request-1');
    expect(result.response.message).toBe('Beans');
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 2, hasInputUsage: true, hasOutputUsage: true });
  });

  it('executes multiple tool calls and preserves assistant/tool ordering', async () => {
    const ai = {
      respond: jest.fn()
        .mockResolvedValueOnce({ toolCalls: [{ id: 'one', name: 'search_products', arguments: { query: 'beans' } }, { id: 'two', name: 'search_products', arguments: { query: 'rice' } }] })
        .mockResolvedValueOnce({ final: { message: 'Options', recommendations: [] } }),
    };
    const requestMessages: AIMessage[] = [...messages];
    await new ModelToolLoop(ai as never, catalog as never).run(requestMessages, 'request-1');
    expect(requestMessages.map((message) => message.toolCallId)).toEqual([undefined, 'one', 'two', 'one', 'two']);
  });

  it('rejects unsupported tools and malformed arguments', async () => {
    const unsupported = { respond: jest.fn().mockResolvedValue({ toolCalls: [{ id: '1', name: 'other_tool', arguments: {} }] }) };
    await expect(new ModelToolLoop(unsupported as never, catalog as never).run([...messages], 'request-1')).rejects.toMatchObject({ cause: expect.any(BadRequestException) });
    const malformed = { respond: jest.fn().mockResolvedValue({ toolCalls: [{ id: '1', name: 'search_products', arguments: {} }] }) };
    await expect(new ModelToolLoop(malformed as never, catalog as never).run([...messages], 'request-1')).rejects.toMatchObject({ cause: expect.objectContaining({ message: expect.stringContaining('Malformed search_products arguments') }) });
  });

  it('stops after five tool iterations', async () => {
    const ai = { respond: jest.fn().mockResolvedValue({ toolCalls: [{ id: '1', name: 'search_products', arguments: { query: 'beans' } }] }) };
    await expect(new ModelToolLoop(ai as never, catalog as never).run([...messages], 'request-1')).rejects.toThrow('Assistant iteration limit reached');
    expect(ai.respond).toHaveBeenCalledTimes(5);
  });
});
