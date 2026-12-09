import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const started = Date.now();
    const method = request.method;
    const route = request.route?.path ?? request.path;
    const finish = (statusCode: number): void => {
      const status = `${Math.floor(statusCode / 100)}xx`;
      const labels = { method, route, status };
      this.metrics.increment('http_requests_total', labels);
      this.metrics.observe('http_request_duration_ms', Date.now() - started, labels);
      if (statusCode >= 400) this.metrics.increment('http_errors_total', labels);
    };
    return next.handle().pipe(
      tap(() => finish(response.statusCode)),
      catchError((error: unknown) => {
        const statusCode = typeof error === 'object' && error !== null && 'getStatus' in error && typeof error.getStatus === 'function'
          ? error.getStatus()
          : 500;
        finish(statusCode);
        return throwError(() => error);
      }),
    );
  }
}
