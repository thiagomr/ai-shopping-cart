import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 200 }) name!: string;
  @Column('text') description!: string;
  @Column({ name: 'image_url', length: 500 }) imageUrl!: string;
  @Column('numeric', { precision: 10, scale: 2 }) price!: string;
  @Column({ length: 3, default: 'USD' }) currency!: string;
  @Index() @Column({ length: 80 }) category!: string;
  @Column('text', { array: true, default: '{}' }) tags!: string[];
  @Column('jsonb', { default: {} }) dietary!: Record<string, boolean>;
  @Column({ length: 80 }) unit!: string;
  @Index() @Column({ default: 0 }) stock!: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
