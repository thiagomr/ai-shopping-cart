import { Controller, Get, Query } from '@nestjs/common';
import { AdminRunsQueryDto } from './admin-runs.dto';
import { AdminRunsService } from './admin-runs.service';

@Controller('admin/assistant-runs')
export class AdminRunsController {
  constructor(private readonly adminRuns: AdminRunsService) {}

  @Get()
  list(@Query() query: AdminRunsQueryDto) {
    return this.adminRuns.list(query);
  }
}
