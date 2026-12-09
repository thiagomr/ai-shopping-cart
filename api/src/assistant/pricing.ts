export type Pricing = { inputPerMillion: number; outputPerMillion: number };
export type CostResult = { costUsd: number | null; costStatus: 'known' | 'unknown' };

export const MODEL_PRICING: Record<string, Pricing> = {
  'gpt-4.1-mini': { inputPerMillion: 0.4, outputPerMillion: 1.6 },
};

export function calculateCost(model: string, inputTokens?: number, outputTokens?: number): CostResult {
  const pricing = MODEL_PRICING[model];
  if (!pricing || inputTokens === undefined || outputTokens === undefined) return { costUsd: null, costStatus: 'unknown' };
  const costUsd = (inputTokens * pricing.inputPerMillion + outputTokens * pricing.outputPerMillion) / 1_000_000;
  return { costUsd: Number(costUsd.toFixed(6)), costStatus: 'known' };
}
