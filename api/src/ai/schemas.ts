import { z } from 'zod';

const nullableOptional = <T extends z.ZodTypeAny>(schema: T) => z.preprocess((value) => value === null ? undefined : value, schema.optional());

export const searchProductsSchema = z.object({
  query: z.string().trim().min(1).max(100),
  category: nullableOptional(z.string().trim().min(1).max(80)),
  diet: nullableOptional(z.array(z.string().trim().min(1).max(40)).max(8)),
  maxPrice: nullableOptional(z.number().min(0).max(100000)),
  inStockOnly: z.boolean().optional().default(true),
  limit: z.number().int().min(1).max(20).optional().default(10),
});

export const finalResponseSchema = z.object({
  message: z.string().min(1).max(2000),
  recommendations: z.array(z.object({ productId: z.string().trim().min(1).max(100), quantity: z.number().int().min(1).max(100), reason: z.string().max(500) })).max(50),
  budget: nullableOptional(z.number().min(0)),
  followUp: nullableOptional(z.string().max(500)),
  clarification: z.boolean().optional().default(false),
});

export type FinalResponse = z.infer<typeof finalResponseSchema>;
