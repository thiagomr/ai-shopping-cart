import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Product } from '../catalog/product.entity';
import dataSource from './data-source';
import { catalogSeed } from './catalog-seed';

async function seed(): Promise<void> {
  const source: DataSource = await dataSource.initialize();
  const repository = source.getRepository(Product);
  await repository.query('TRUNCATE TABLE products CASCADE');
  const products = catalogSeed.map((product) => repository.create(product));
  await repository.save(products);
  await source.destroy();
}

void seed().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
