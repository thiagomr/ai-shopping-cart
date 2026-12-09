import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartItem } from './cart/cart-item.entity';
import { Cart } from './cart/cart.entity';
import { CartModule } from './cart/cart.module';
import { Product } from './catalog/product.entity';
import { CatalogModule } from './catalog/catalog.module';
import { HealthController } from './health.controller';
import { AssistantRun } from './assistant/assistant.entity';
import { AssistantModule } from './assistant/assistant.module';
import { Conversation } from './assistant/conversation.entity';
import { AssistantMessage } from './assistant/message.entity';
import { MetricsModule } from './metrics/metrics.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize: false,
      migrationsRun: false,
    }),
    TypeOrmModule.forFeature([Product, Cart, CartItem, AssistantRun, Conversation, AssistantMessage]),
    CatalogModule,
    CartModule,
    AssistantModule,
    MetricsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
