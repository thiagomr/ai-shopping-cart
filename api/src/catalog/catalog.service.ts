import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Brackets } from 'typeorm';
import { Product } from './product.entity';
import { ProductQueryDto } from './dto/product-query.dto';

export interface ProductSearchService {
  search(params: ProductSearchParams): Promise<Product[]>;
}

export interface ProductSearchParams {
  query?: string; category?: string; diet?: string[]; maxPrice?: number; inStockOnly?: boolean; limit?: number; offset?: number;
}

@Injectable()
export class CatalogService implements ProductSearchService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  async search(params: ProductSearchParams): Promise<Product[]> {
    const qb = this.products.createQueryBuilder('product');
    if (params.query) {
      const aliases: Record<string, string> = { shell: 'tortilla', shells: 'tortilla', filling: 'beans', fillings: 'beans', topping: 'salsa', toppings: 'salsa' };
      const terms = [...new Set(params.query.trim().toLowerCase().split(/\s+/).filter(Boolean).map((term) => aliases[term] ?? term))];
      qb.andWhere(new Brackets((search) => {
        terms.forEach((term, index) => {
          search.orWhere(`product.name ILIKE :query${index} OR product.description ILIKE :query${index} OR :tag${index} = ANY(product.tags)`, {
            [`query${index}`]: `%${term}%`,
            [`tag${index}`]: term.toLowerCase(),
          });
        });
      }));
      const relevance = terms.map((_, index) => `(CASE WHEN product.name ILIKE :query${index} THEN 3 WHEN :tag${index} = ANY(product.tags) THEN 2 WHEN product.description ILIKE :query${index} THEN 1 ELSE 0 END)`).join(' + ');
      qb.addSelect(`(${relevance})`, 'relevance').orderBy('relevance', 'DESC');
    }
    if (params.category) qb.andWhere('product.category = :category', { category: params.category });
    if (params.maxPrice !== undefined) qb.andWhere('product.price <= :maxPrice', { maxPrice: params.maxPrice });
    if (params.inStockOnly) qb.andWhere('product.stock > 0');
    for (const [index, diet] of (params.diet ?? []).entries()) qb.andWhere(`product.dietary ->> :diet${index} = 'true'`, { [`diet${index}`]: diet });
    return qb.addOrderBy('product.name', 'ASC').take(params.limit ?? 20).skip(params.offset ?? 0).getMany();
  }

  async findById(id: string): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  toSearchResult(product: Product) {
    return { id: product.id, name: product.name, description: product.description, price: Number(product.price), currency: product.currency, category: product.category, unit: product.unit, stock: product.stock, tags: product.tags, dietary: product.dietary, imageUrl: product.imageUrl };
  }

  query(dto: ProductQueryDto): Promise<Product[]> { return this.search({ ...dto, diet: dto.diet ? dto.diet.split(',').map((value) => value.trim()).filter(Boolean) : undefined }); }
}
