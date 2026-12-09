import { RecommendationFinalizer } from './recommendation-finalizer';

describe('RecommendationFinalizer', () => {
  const product = { id: 'product-1', name: 'Beans', price: '3.50', stock: 2, imageUrl: 'beans.jpg' };
  const response = { message: 'Beans', recommendations: [{ productId: product.id, quantity: 2, reason: 'Protein' }], budget: 10, followUp: undefined, clarification: false };

  it('filters missing and out-of-stock products and computes totals', async () => {
    const catalog = {
      findById: jest.fn(async (id: string) => id === product.id ? product : Promise.reject(new Error('missing'))),
    };
    const result = await new RecommendationFinalizer(catalog as never).finalize({
      ...response,
      recommendations: [...response.recommendations, { productId: 'missing', quantity: 1, reason: 'unknown' }, { productId: product.id, quantity: 3, reason: 'too much' }],
    });
    expect(result.recommendations).toHaveLength(1);
    expect(result.totals).toMatchObject({ proposed: 7, withinBudget: true });
  });

  it('reports no matches and over-budget totals using computed catalog values', async () => {
    const catalog = { findById: jest.fn(async () => product) };
    const finalizer = new RecommendationFinalizer(catalog as never);
    const noMatches = await finalizer.finalize({ ...response, recommendations: [] });
    expect(noMatches.noMatches).toBe(true);
    expect(noMatches.responseMessage).toContain('could not find');
    const overBudget = await finalizer.finalize({ ...response, budget: 5 });
    expect(overBudget.overBudget).toBe(true);
    expect(overBudget.responseMessage).toContain('over your $5.00 budget');
  });
});
