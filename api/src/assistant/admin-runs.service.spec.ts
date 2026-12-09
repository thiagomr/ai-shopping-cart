import { BadRequestException } from '@nestjs/common';
import { AdminRunsService } from './admin-runs.service';

describe('AdminRunsService', () => {
  it('returns stable paginated history and an aggregate summary', async () => {
    const queryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ totalRuns: '2', successfulRuns: '1', failedRuns: '1', inputTokens: '10', outputTokens: '20', toolCalls: '3', knownCostUsd: '0.12' }),
    };
    const runs = {
      findAndCount: jest.fn().mockResolvedValue([[{
        id: 'run-1', requestId: 'req-1', model: 'gpt-4.1-mini', latencyMs: 42, toolCallsCount: 1,
        inputTokens: 10, outputTokens: 20, costUsd: '0.120000', costStatus: 'known', createdAt: new Date('2026-12-09T10:00:00Z'),
      }], 2]),
      createQueryBuilder: jest.fn(() => queryBuilder),
    };
    const result = await new AdminRunsService(runs as never).list({ from: '2026-12-09T00:00:00Z', to: '2026-12-10T00:00:00Z', page: 2, pageSize: 1 });
    expect(result.pagination).toEqual({ page: 2, pageSize: 1, total: 2, totalPages: 2 });
    expect(result.items[0]).toMatchObject({ requestId: 'req-1', status: 'success', costStatus: 'known' });
    expect(result.summary.knownCostUsd).toBe(0.12);
  });

  it('rejects an invalid or reversed date range', async () => {
    const service = new AdminRunsService({} as never);
    await expect(service.list({ from: '2026-12-10T00:00:00Z', to: '2026-12-09T00:00:00Z' })).rejects.toThrow(BadRequestException);
  });

  it('includes the full day when the end date is date-only', async () => {
    const runs = {
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({}),
      })),
    };

    await new AdminRunsService(runs as never).list({ from: '2026-12-03', to: '2026-12-09' });

    const range = runs.findAndCount.mock.calls[0][0].where.createdAt;
    expect(range.value[0]).toEqual(new Date('2026-12-03T00:00:00.000Z'));
    expect(range.value[1]).toEqual(new Date('2026-12-09T23:59:59.999Z'));
  });
});
