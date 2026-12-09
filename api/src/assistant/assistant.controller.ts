import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AssistantService } from './assistant.service';
import { ChatDto } from './chat.dto';

@ApiTags('assistant')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}
  @Post('chat') chat(@Body() dto: ChatDto) { return this.assistant.chat(dto); }
}
