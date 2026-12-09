import { BadRequestException } from '@nestjs/common';
import { AssistantService } from './assistant.service';

describe('AssistantService', () => {
  const product = { id: '11111111-1111-4111-8111-111111111111', name: 'Beans', price: '3.50', stock: 10, imageUrl: 'https://example.com/beans.jpg' };
  const runRepo = { create: jest.fn((value) => value), save: jest.fn(async (value) => value) };
  const catalog = { search: jest.fn(async () => [product]), toSearchResult: jest.fn(() => product), findById: jest.fn(async (id: string) => id === product.id ? product : Promise.reject(new Error('missing'))) };
  const client = (responses: unknown[]) => ({ respond: jest.fn(async () => responses.shift()) });

  it('executes a validated tool call and computes totals', async () => {
    const ai = { respond: jest.fn().mockResolvedValueOnce({ toolCalls: [{ id: '1', name: 'search_products', arguments: { query: 'beans', category: null, diet: null, maxPrice: null, inStockOnly: true, limit: 10 } }] }).mockResolvedValueOnce({ final: { message: 'Beans', recommendations: [{ productId: product.id, quantity: 2, reason: 'Protein' }], budget: 10, followUp: null } }) };
    const service = new AssistantService(ai as never, catalog as never, runRepo as never);
    const result = await service.chat({ cartId: '11111111-1111-4111-8111-111111111111', message: 'beans' });
    expect(result.totals).toMatchObject({ proposed: 7, withinBudget: true });
    expect(result.recommendations[0].imageUrl).toBe(product.imageUrl);
    expect(catalog.search).toHaveBeenCalled();
  });

  it('preserves every function call before sending multiple tool outputs', async () => {
    const ai = {
      respond: jest.fn()
        .mockResolvedValueOnce({
          toolCalls: [
            { id: 'call-1', name: 'search_products', arguments: { query: 'shells' } },
            { id: 'call-2', name: 'search_products', arguments: { query: 'beans' } },
          ],
        })
        .mockResolvedValueOnce({ final: { message: 'Options', recommendations: [] } }),
    };
    const service = new AssistantService(ai as never, catalog as never, runRepo as never);
    await service.chat({ cartId: product.id, message: 'tacos' });
    const secondRequest = ai.respond.mock.calls[1][0];
    expect(secondRequest.messages).toEqual(expect.arrayContaining([
      expect.objectContaining({ role: 'assistant', toolCallId: 'call-1' }),
      expect.objectContaining({ role: 'assistant', toolCallId: 'call-2' }),
      expect.objectContaining({ role: 'tool', toolCallId: 'call-1' }),
      expect.objectContaining({ role: 'tool', toolCallId: 'call-2' }),
    ]));
  });

  it('removes hallucinated and unavailable recommendations', async () => {
    const ai = { respond: jest.fn().mockResolvedValue({ final: { message: 'Options', recommendations: [{ productId: 'not-a-product-id', quantity: 20, reason: 'stock' }, { productId: 'hallucinated-id', quantity: 1, reason: 'fake' }] } }) };
    const service = new AssistantService(ai as never, catalog as never, runRepo as never);
    const result = await service.chat({ cartId: '11111111-1111-4111-8111-111111111111', message: 'beans' });
    expect(result.recommendations).toEqual([]);
    expect(result.message).toBe('I could not find matching in-stock products in the catalog for that request.');
    expect(result.totals.proposed).toBe(0);
  });

  it('does not trust model prose when the computed total exceeds budget', async () => {
    const ai = { respond: jest.fn().mockResolvedValue({ final: { message: 'This fits your budget.', recommendations: [{ productId: product.id, quantity: 3, reason: 'food' }], budget: 5 } }) };
    const service = new AssistantService(ai as never, catalog as never, runRepo as never);
    const result = await service.chat({ cartId: product.id, message: 'food under $5' });
    expect(result.message).toContain('over your $5.00 budget');
    expect(result.totals.withinBudget).toBe(false);
  });

  it('rejects malformed tool arguments and iteration exhaustion', async () => {
    const malformed = new AssistantService({ respond: jest.fn().mockResolvedValue({ toolCalls: [{ id: '1', name: 'search_products', arguments: {} }] }) } as never, catalog as never, runRepo as never);
    await expect(malformed.chat({ cartId: product.id, message: 'x' })).rejects.toThrow(BadRequestException);
    const exhausted = new AssistantService({ respond: jest.fn().mockResolvedValue({ toolCalls: [{ id: '1', name: 'search_products', arguments: { query: 'x' } }] }) } as never, catalog as never, runRepo as never);
    await expect(exhausted.chat({ cartId: product.id, message: 'x' })).rejects.toThrow('iteration limit');
  });

  it('records known usage cost, conversation messages, and success metrics', async () => {
    const previousModel = process.env.OPENAI_MODEL;
    process.env.OPENAI_MODEL = 'gpt-4.1-mini';
    const conversations = { create: jest.fn((value) => value), save: jest.fn(async () => ({ id: 'conversation-1' })) };
    const messages = { create: jest.fn((value) => value), save: jest.fn(async (value) => value) };
    const metrics = { increment: jest.fn() };
    const ai = { respond: jest.fn().mockResolvedValue({ usage: { inputTokens: 1000, outputTokens: 500 }, final: { message: 'Beans', recommendations: [] } }) };
    try {
      const service = new AssistantService(ai as never, catalog as never, runRepo as never, metrics as never, conversations as never, messages as never);
      await service.chat({ cartId: product.id, message: 'beans' });
      expect(runRepo.save).toHaveBeenLastCalledWith(expect.objectContaining({ costStatus: 'known', costUsd: '0.001200' }));
      expect(messages.save).toHaveBeenCalledWith(expect.objectContaining({ role: 'user', conversationId: 'conversation-1' }));
      expect(messages.save).toHaveBeenCalledWith(expect.objectContaining({ role: 'assistant', conversationId: 'conversation-1' }));
      expect(metrics.increment).toHaveBeenCalledWith('ai_requests_total', { model: 'gpt-4.1-mini', outcome: 'success' });
    } finally {
      if (previousModel === undefined) delete process.env.OPENAI_MODEL;
      else process.env.OPENAI_MODEL = previousModel;
    }
  });

  it('records error metrics when the model loop fails', async () => {
    const metrics = { increment: jest.fn() };
    const ai = { respond: jest.fn().mockRejectedValue(new Error('provider failed')) };
    const service = new AssistantService(ai as never, catalog as never, runRepo as never, metrics as never);
    await expect(service.chat({ cartId: product.id, message: 'beans' })).rejects.toThrow('provider failed');
    expect(metrics.increment).toHaveBeenCalledWith('ai_requests_total', { model: expect.any(String), outcome: 'error' });
  });
});
