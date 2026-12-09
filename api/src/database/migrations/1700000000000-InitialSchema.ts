import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(`CREATE TABLE products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(200) NOT NULL, description text NOT NULL, price numeric(10,2) NOT NULL CHECK (price >= 0), currency varchar(3) NOT NULL DEFAULT 'USD', category varchar(80) NOT NULL, tags text[] NOT NULL DEFAULT '{}', dietary jsonb NOT NULL DEFAULT '{}'::jsonb, unit varchar(80) NOT NULL, stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE INDEX products_category_idx ON products(category)`);
    await queryRunner.query(`CREATE INDEX products_stock_idx ON products(stock)`);
    await queryRunner.query(`CREATE TABLE carts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status varchar(20) NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE cart_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES products(id), quantity integer NOT NULL CHECK (quantity > 0), UNIQUE(cart_id, product_id))`);
    await queryRunner.query(`CREATE TABLE assistant_runs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id varchar(100) NOT NULL, prompt_version varchar(30) NOT NULL DEFAULT 'system.v1', model varchar(100) NOT NULL DEFAULT 'configured-model', tool_calls_count integer NOT NULL DEFAULT 0, input_tokens integer, output_tokens integer, latency_ms integer NOT NULL DEFAULT 0, cost_usd numeric(10,6) NOT NULL DEFAULT 0, error text, created_at timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE conversations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cart_id uuid NOT NULL REFERENCES carts(id), created_at timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE assistant_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, role varchar(20) NOT NULL, content text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE assistant_runs');
    await queryRunner.query('DROP TABLE assistant_messages');
    await queryRunner.query('DROP TABLE conversations');
    await queryRunner.query('DROP TABLE cart_items');
    await queryRunner.query('DROP TABLE carts');
    await queryRunner.query('DROP TABLE products');
  }
}
