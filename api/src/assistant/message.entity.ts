import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('assistant_messages')
export class AssistantMessage {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'conversation_id' }) conversationId!: string;
  @Column({ length: 20 }) role!: 'user' | 'assistant' | 'tool';
  @Column('text') content!: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
