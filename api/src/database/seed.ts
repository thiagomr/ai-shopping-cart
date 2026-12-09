import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Product } from '../catalog/product.entity';
import dataSource from './data-source';

const categories = ['produce', 'pantry', 'dairy', 'bakery', 'beverages'];
const names = ['Tomato', 'Black beans', 'Corn tortillas', 'Cheddar cheese', 'Avocado', 'Brown rice', 'Salsa', 'Lime', 'Spinach', 'Sparkling water', 'Eggs', 'Bread', 'Milk', 'Butter', 'Banana', 'Oats'];

async function seed(): Promise<void> {
  const source: DataSource = await dataSource.initialize();
  const repository = source.getRepository(Product);
  await repository.query('TRUNCATE TABLE products CASCADE');
  const products = Array.from({ length: 200 }, (_, index) => {
    const name = `${names[index % names.length]} ${index + 1}`;
    const baseTag = names[index % names.length].toLowerCase();
    const tacoTags = ['tomato', 'black beans', 'corn tortillas', 'avocado', 'salsa', 'cheddar cheese', 'lime'].some((term) => baseTag.includes(term))
      ? ['taco', 'ingredient']
      : [];
    return repository.create({
      name,
      description: `Fresh grocery product ${name}`,
      price: (1.5 + (index % 30) * 0.75).toFixed(2),
      currency: 'USD',
      category: categories[index % categories.length],
      tags: [baseTag, categories[index % categories.length], ...tacoTags],
      dietary: { vegetarian: true, vegan: index % 4 !== 0, gluten_free: index % 5 !== 0 },
      unit: index % 2 === 0 ? 'each' : '500 g',
      stock: 5 + (index % 40),
    });
  });
  await repository.save(products);
  await source.destroy();
}

void seed().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
