import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { CartController } from './cart.controller';
import { CartItem } from './cart-item.entity';
import { Cart } from './cart.entity';
import { CartService } from './cart.service';

@Module({ imports: [TypeOrmModule.forFeature([Cart, CartItem]), CatalogModule], controllers: [CartController], providers: [CartService] })
export class CartModule {}
