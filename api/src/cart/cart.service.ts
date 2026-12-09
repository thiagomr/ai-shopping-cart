import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { CartItem } from './cart-item.entity';
import { Cart } from './cart.entity';
import { CartItemDto } from './dto/cart-item.dto';

@Injectable()
export class CartService {
  constructor(@InjectRepository(Cart) private readonly carts: Repository<Cart>, @InjectRepository(CartItem) private readonly items: Repository<CartItem>, private readonly catalog: CatalogService) {}

  async create(): Promise<Cart> { return this.carts.save(this.carts.create({ status: 'active' })); }
  async get(id: string): Promise<Cart & { total: number }> {
    const cart = await this.carts.findOne({ where: { id }, relations: { items: { product: true } } });
    if (!cart) throw new NotFoundException('Cart not found');
    return Object.assign(cart, { total: this.total(cart) });
  }
  private total(cart: Cart): number { return Number((cart.items ?? []).reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0).toFixed(2)); }
  private async active(id: string): Promise<Cart> { const cart = await this.get(id); if (cart.status !== 'active') throw new BadRequestException('Cart is not active'); return cart; }
  async add(id: string, dto: CartItemDto): Promise<Cart & { total: number }> {
    const cart = await this.active(id); const product = await this.catalog.findById(dto.productId);
    const existing = cart.items.find((item) => item.product.id === product.id);
    const quantity = (existing?.quantity ?? 0) + dto.quantity;
    if (quantity > product.stock) throw new BadRequestException('Requested quantity exceeds stock');
    if (existing) existing.quantity = quantity; else cart.items.push(this.items.create({ cart, product, quantity }));
    await this.items.save(existing ?? cart.items.at(-1)!);
    return this.get(id);
  }
  async update(id: string, productId: string, quantity: number): Promise<Cart & { total: number }> {
    const cart = await this.active(id); const item = cart.items.find((entry) => entry.product.id === productId);
    if (!item) throw new NotFoundException('Cart item not found');
    if (quantity > item.product.stock) throw new BadRequestException('Requested quantity exceeds stock');
    item.quantity = quantity; await this.items.save(item); return this.get(id);
  }
  async remove(id: string, productId: string): Promise<Cart & { total: number }> {
    const cart = await this.active(id); const item = cart.items.find((entry) => entry.product.id === productId);
    if (!item) throw new NotFoundException('Cart item not found');
    await this.items.remove(item); return this.get(id);
  }
}
