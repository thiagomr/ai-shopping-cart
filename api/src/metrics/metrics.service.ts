import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry } from '@prometheus-io/client';

type Labels = Record<string, string>;

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();
  private readonly counters: Record<string, Counter<string>> = {
    http_requests_total: this.counter('http_requests_total', 'Total HTTP requests.', ['method', 'route', 'status']),
    http_errors_total: this.counter('http_errors_total', 'Total HTTP errors.', ['method', 'route', 'status']),
    ai_requests_total: this.counter('ai_requests_total', 'Total assistant requests.', ['model', 'outcome']),
    ai_tokens_total: this.counter('ai_tokens_total', 'Total AI tokens.', ['model', 'direction']),
    ai_tool_calls_total: this.counter('ai_tool_calls_total', 'Total AI tool calls.', ['model']),
    ai_cost_usd_total: this.counter('ai_cost_usd_total', 'Total known AI cost in USD.', ['model']),
  };
  private readonly httpDuration = new Histogram({
    name: 'http_request_duration_ms',
    help: 'HTTP request duration in milliseconds.',
    labelNames: ['method', 'route', 'status'],
    buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
    registers: [this.registry],
  });

  increment(name: string, labels: Labels = {}, value = 1): void {
    const metric = this.counters[name];
    if (!metric) throw new Error(`Unknown counter: ${name}`);
    metric.inc(labels, value);
  }

  observe(name: string, value: number, labels: Labels = {}): void {
    if (name !== 'http_request_duration_ms') throw new Error(`Unknown histogram: ${name}`);
    this.httpDuration.observe(labels, value);
  }

  exposition(): Promise<string> {
    return this.registry.metrics();
  }

  private counter(name: string, help: string, labelNames: string[]): Counter<string> {
    return new Counter({ name, help, labelNames, registers: [this.registry] });
  }
}
