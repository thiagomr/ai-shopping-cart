import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AI_CLIENT, AIResponse, ResponsesClient } from './ai.types';

@Injectable()
export class AiService {
  constructor(@Inject(AI_CLIENT) private readonly client: ResponsesClient) {}
  async respond(input: Parameters<ResponsesClient['respond']>[0]): Promise<AIResponse> {
    const retries = Number(process.env.AI_RETRIES ?? 2);
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS ?? 10000));
      try {
        return await this.client.respond({ ...input, signal: controller.signal });
      } catch (error) {
        lastError = error;
        if (attempt < retries) await new Promise((resolve) => setTimeout(resolve, 25 * 2 ** attempt));
      } finally {
        clearTimeout(timer);
      }
    }
    throw new ServiceUnavailableException(`Assistant provider failed: ${String(lastError)}`);
  }
}
