import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiService } from '../ai/ai.service';
import { OpenAiResponsesClient } from '../ai/openai-client';
import { AI_CLIENT } from '../ai/ai.types';
import { CatalogModule } from '../catalog/catalog.module';
import { AssistantController } from './assistant.controller';
import { AssistantRun } from './assistant.entity';
import { Conversation } from './conversation.entity';
import { AssistantMessage } from './message.entity';
import { AssistantService } from './assistant.service';
import { AdminRunsController } from './admin-runs.controller';
import { AdminRunsService } from './admin-runs.service';
import { ModelToolLoop } from './model-tool-loop';
import { RecommendationFinalizer } from './recommendation-finalizer';

@Module({
  imports: [TypeOrmModule.forFeature([AssistantRun, Conversation, AssistantMessage]), CatalogModule],
  controllers: [AssistantController, AdminRunsController],
  providers: [AssistantService, AdminRunsService, ModelToolLoop, RecommendationFinalizer, AiService, OpenAiResponsesClient, { provide: AI_CLIENT, useExisting: OpenAiResponsesClient }],
})
export class AssistantModule {}
