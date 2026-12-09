import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('assistant_runs')
export class AssistantRun {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'request_id', length: 100 }) requestId!: string;
  @Column({ name: 'prompt_version', length: 30, default: 'system.v1' }) promptVersion!: string;
  @Column({ length: 100, default: 'configured-model' }) model!: string;
  @Column({ name: 'tool_calls_count', default: 0 }) toolCallsCount!: number;
  @Column({ name: 'input_tokens', nullable: true }) inputTokens?: number;
  @Column({ name: 'output_tokens', nullable: true }) outputTokens?: number;
  @Column({ name: 'latency_ms', default: 0 }) latencyMs!: number;
  @Column({ name: 'cost_usd', type: 'numeric', precision: 10, scale: 6, nullable: true }) costUsd?: string | null;
  @Column({ name: 'cost_status', length: 10, default: 'unknown' }) costStatus!: 'known' | 'unknown';
  @Column({ name: 'error', nullable: true }) error?: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
