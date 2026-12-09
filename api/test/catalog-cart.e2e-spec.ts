import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { CatalogController } from '../src/catalog/catalog.controller';
import { CatalogService } from '../src/catalog/catalog.service';
import { CartController } from '../src/cart/cart.controller';
import { CartService } from '../src/cart/cart.service';

describe('catalog and cart HTTP contracts', () => {
  let app: INestApplication;
  const catalog = { query: jest.fn(async () => [{ id: 'p1', name: 'Beans', imageUrl: 'https://example.com/beans.jpg' }]), findById: jest.fn(async () => ({ id: 'p1', name: 'Beans', imageUrl: 'https://example.com/beans.jpg' })) };
  const carts = { create: jest.fn(async () => ({ id: 'c1' })), get: jest.fn(async () => ({ id: 'c1', total: 3.5 })), add: jest.fn(async () => ({ id: 'c1', total: 3.5 })), update: jest.fn(), remove: jest.fn() };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [CatalogController, CartController], providers: [{ provide: CatalogService, useValue: catalog }, { provide: CartService, useValue: carts }] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });
  afterAll(() => app.close());

  it('creates a cart and returns catalog products', async () => {
    await request(app.getHttpServer()).post('/carts').expect(201).expect({ id: 'c1' });
    await request(app.getHttpServer()).get('/products').expect(200).expect([{ id: 'p1', name: 'Beans', imageUrl: 'https://example.com/beans.jpg' }]);
  });

  it('rejects invalid quantities at the HTTP boundary', async () => {
    await request(app.getHttpServer()).post('/carts/c1/items').send({ productId: 'p1', quantity: 0 }).expect(400);
  });
});
