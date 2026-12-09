import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { AssistantRun } from './assistant.entity';

type DateRange = { from: Date; to: Date };
const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class AdminRunsService {
  constructor(@InjectRepository(AssistantRun) private readonly runs: Repository<AssistantRun>) {}

  async list(query: { from?: string; to?: string; page?: number; pageSize?: number }) {
    const range = this.dateRange(query.from, query.to);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const [items, total] = await this.runs.findAndCount({
      where: { createdAt: Between(range.from, range.to) },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const summary = await this.summary(range);
    return {
      items: items.map((run) => ({
        id: run.id,
        requestId: run.requestId,
        model: run.model,
        status: run.error ? 'error' : 'success',
        error: run.error ?? null,
        latencyMs: run.latencyMs,
        toolCallsCount: run.toolCallsCount,
        inputTokens: run.inputTokens ?? null,
        outputTokens: run.outputTokens ?? null,
        costUsd: run.costUsd ?? null,
        costStatus: run.costStatus,
        createdAt: run.createdAt.toISOString(),
      })),
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      summary,
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
    };
  }

  private dateRange(from?: string, to?: string): DateRange {
    const now = new Date();
    const start = from ? new Date(from) : new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const end = to ? new Date(to) : now;
    if (to && dateOnlyPattern.test(to)) end.setUTCHours(23, 59, 59, 999);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
      throw new BadRequestException('The from date must be earlier than the to date');
    }
    return { from: start, to: end };
  }

  private async summary(range: DateRange) {
    const raw = await this.runs.createQueryBuilder('run')
      .select('COUNT(*)', 'totalRuns')
      .addSelect(`COUNT(*) FILTER (WHERE run.error IS NULL)`, 'successfulRuns')
      .addSelect(`COUNT(*) FILTER (WHERE run.error IS NOT NULL)`, 'failedRuns')
      .addSelect('COALESCE(SUM(run.input_tokens), 0)', 'inputTokens')
      .addSelect('COALESCE(SUM(run.output_tokens), 0)', 'outputTokens')
      .addSelect('COALESCE(SUM(run.tool_calls_count), 0)', 'toolCalls')
      .addSelect(`COALESCE(SUM(run.cost_usd) FILTER (WHERE run.cost_status = 'known'), 0)`, 'knownCostUsd')
      .where('run.created_at BETWEEN :from AND :to', range)
      .getRawOne<Record<string, string>>();
    return {
      totalRuns: Number(raw?.totalRuns ?? 0),
      successfulRuns: Number(raw?.successfulRuns ?? 0),
      failedRuns: Number(raw?.failedRuns ?? 0),
      inputTokens: Number(raw?.inputTokens ?? 0),
      outputTokens: Number(raw?.outputTokens ?? 0),
      toolCalls: Number(raw?.toolCalls ?? 0),
      knownCostUsd: Number(raw?.knownCostUsd ?? 0),
    };
  }
}
