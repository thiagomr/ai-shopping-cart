import { Injectable } from '@nestjs/common';
import { AIResponse, ResponsesClient } from './ai.types';

@Injectable()
export class DefaultResponsesClient implements ResponsesClient {
  async respond(): Promise<AIResponse> {
    throw new Error('No AI provider configured');
  }
}
