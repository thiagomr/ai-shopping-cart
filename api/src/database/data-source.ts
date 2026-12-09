import 'dotenv/config';
import { DataSource } from 'typeorm';
import { CartItem } from '../cart/cart-item.entity';
import { Cart } from '../cart/cart.entity';
import { Product } from '../catalog/product.entity';
import { AssistantRun } from '../assistant/assistant.entity';
import { Conversation } from '../assistant/conversation.entity';
import { AssistantMessage } from '../assistant/message.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Product, Cart, CartItem, AssistantRun, Conversation, AssistantMessage],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
