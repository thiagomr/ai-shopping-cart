import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CartService } from './cart.service';

describe('CartService', () => {
  const product = (id: string, price: string, stock: number) => ({ id, price, stock });
  const setup = (items: unknown[] = []) => {
    const carts = { create: jest.fn((value) => value), save: jest.fn(async (value) => value), findOne: jest.fn(async () => ({ id: 'cart', status: 'active', items })) };
    const itemRepo = { create: jest.fn((value) => value), save: jest.fn(async (value) => value), remove: jest.fn(async () => undefined) };
    const catalog = { findById: jest.fn(async (id: string) => product(id, '3.50', 10)) };
    return { service: new CartService(carts as never, itemRepo as never, catalog as never), carts, itemRepo, catalog };
  };

  it('computes totals and merges repeated additions', async () => {
    const item = { product: product('p1', '2.25', 10), quantity: 2 };
    const { service } = setup([item]);
    const result = await service.add('cart', { productId: 'p1', quantity: 3 });
    expect(item.quantity).toBe(5);
    expect(result.total).toBe(11.25);
  });

  it('rejects additions above stock', async () => {
    const { service } = setup();
    await expect(service.add('cart', { productId: 'p1', quantity: 11 })).rejects.toThrow(BadRequestException);
  });

  it('rejects missing cart items on update and remove', async () => {
    const { service } = setup();
    await expect(service.update('cart', 'p1', 1)).rejects.toThrow(NotFoundException);
    await expect(service.remove('cart', 'p1')).rejects.toThrow(NotFoundException);
  });
});
