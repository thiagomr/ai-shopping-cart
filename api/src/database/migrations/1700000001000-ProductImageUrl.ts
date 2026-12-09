import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProductImageUrl1700000001000 implements MigrationInterface {
  name = 'ProductImageUrl1700000001000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const [{ count }] = await queryRunner.query('SELECT COUNT(*)::int AS count FROM products');
    if (count > 0) {
      throw new Error('Cannot add products.image_url while existing products lack curated HTTPS image URLs; empty the catalog and rerun migrations.');
    }
    await queryRunner.query('ALTER TABLE products ADD COLUMN image_url varchar(500) NOT NULL');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE products DROP COLUMN image_url');
  }
}
