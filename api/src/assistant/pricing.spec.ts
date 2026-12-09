import { calculateCost } from './pricing';

describe('assistant pricing', () => {
  it('calculates known model cost from input and output tokens', () => {
    expect(calculateCost('gpt-4.1-mini', 1_000_000, 500_000)).toEqual({ costUsd: 1.2, costStatus: 'known' });
  });

  it.each([
    ['gpt-4.1-mini', undefined, 10],
    ['unknown-model', 10, 10],
  ])('marks %s without usable pricing as unknown', (model, input, output) => {
    expect(calculateCost(model, input, output)).toEqual({ costUsd: null, costStatus: 'unknown' });
  });
});
