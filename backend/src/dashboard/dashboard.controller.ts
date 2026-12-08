import { Controller, Get, Query } from '@nestjs/common';
import { DashboardQueryDto } from './dashboard-query.dto';
import { DashboardService } from './dashboard.service';

@Controller('api')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Get('services')
  services() {
    return this.dashboardService.services();
  }

  @Get('usage')
  usage(@Query() query: DashboardQueryDto) {
    return this.dashboardService.usage(query);
  }

  @Get('dashboard')
  dashboard(@Query() query: DashboardQueryDto) {
    return this.dashboardService.dashboard(query);
  }
}
