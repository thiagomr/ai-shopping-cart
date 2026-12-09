import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Product } from '../catalog/product.entity';
import { Cart } from './cart.entity';

@Entity('cart_items')
@Unique(['cart', 'product'])
export class CartItem {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => Cart, (cart) => cart.items, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'cart_id' }) cart!: Cart;
  @ManyToOne(() => Product) @JoinColumn({ name: 'product_id' }) product!: Product;
  @Column() quantity!: number;
}
