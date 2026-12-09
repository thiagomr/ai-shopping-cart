import { Injectable } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service';
import { FinalResponse } from '../ai/schemas';

export type Recommendation = FinalResponse['recommendations'][number] & {
  name: string;
  price: number;
  imageUrl: string;
};

export type FinalizedRecommendation = {
  response: FinalResponse;
  recommendations: Recommendation[];
  totals: { proposed: number; cart: number; budget?: number; withinBudget?: boolean };
  noMatches: boolean;
  overBudget: boolean;
  responseMessage: string;
};

@Injectable()
export class RecommendationFinalizer {
  constructor(private readonly catalog: CatalogService) {}

  async finalize(response: FinalResponse): Promise<FinalizedRecommendation> {
    const recommendations: Recommendation[] = [];
    for (const recommendation of response.recommendations) {
      try {
        const product = await this.catalog.findById(recommendation.productId);
        if (product.stock >= recommendation.quantity) {
          recommendations.push({
            ...recommendation,
            name: product.name,
            price: Number(product.price),
            imageUrl: product.imageUrl,
          });
        }
      } catch {
        continue;
      }
    }

    const proposed = Number(recommendations.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2));
    const totals = {
      proposed,
      cart: 0,
      ...(response.budget === undefined ? {} : { budget: response.budget, withinBudget: proposed <= response.budget }),
    };
    const noMatches = recommendations.length === 0 && (!response.clarification || response.recommendations.length > 0);
    const overBudget = response.budget !== undefined && proposed > response.budget;
    const responseMessage = noMatches
      ? 'I could not find matching in-stock products in the catalog for that request.'
      : overBudget
        ? `The available in-stock products total $${proposed.toFixed(2)}, which is over your $${response.budget?.toFixed(2)} budget.`
        : response.message;

    return { response, recommendations, totals, noMatches, overBudget, responseMessage };
  }
}
