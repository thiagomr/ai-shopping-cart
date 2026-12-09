import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { CartItem } from './cart-item.entity';

export type CartStatus = 'active' | 'checked_out';

@Entity('carts')
export class Cart {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 20, default: 'active' }) status!: CartStatus;
  @OneToMany(() => CartItem, (item) => item.cart) items!: CartItem[];
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
