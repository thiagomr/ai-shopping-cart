import { catalogSeed } from './catalog-seed';

describe('curated catalog seed', () => {
  it('contains exactly 50 complete products with valid categories and HTTPS images', () => {
    expect(catalogSeed).toHaveLength(50);
    expect(new Set(catalogSeed.map((product) => product.name)).size).toBe(50);
    expect(catalogSeed.every((product) => ['produce', 'pantry', 'dairy', 'bakery', 'beverages'].includes(product.category))).toBe(true);
    expect(catalogSeed.every((product) => product.name && product.description && product.unit && product.stock > 0 && /^https:\/\//.test(product.imageUrl))).toBe(true);
  });
});
