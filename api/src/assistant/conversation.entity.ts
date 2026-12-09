import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'cart_id' }) cartId!: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
