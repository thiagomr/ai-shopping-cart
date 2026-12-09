import { MetricsService } from './metrics.service';

describe('MetricsService', () => {
  it('renders bounded labeled counters and summaries in Prometheus format', async () => {
    const metrics = new MetricsService();
    metrics.increment('http_requests_total', { method: 'GET', route: '/health', status: '2xx' });
    metrics.observe('http_request_duration_ms', 12, { method: 'GET', route: '/health', status: '2xx' });
    const output = await metrics.exposition();
    expect(output).toContain('http_requests_total{method="GET",route="/health",status="2xx"} 1');
    expect(output).toContain('http_request_duration_ms_count{method="GET",route="/health",status="2xx"} 1');
    expect(output).toContain('http_request_duration_ms_sum{method="GET",route="/health",status="2xx"} 12');
  });
});
