 import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ReportsService } from './reports.service';
import { ReportFilterDto } from './dto/report-filter.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';

@Controller('reports')
  @UseGuards(SanctumGuard)
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
  ) {}

  // DASHBOARD SUMMARY
  @Get('dashboard')
  getDashboardSummary(@Query() dto: ReportFilterDto) {
    return this.reportsService.getDashboardSummary(dto);
  }

  // KEY TRENDS
  @Get('trends')
  getKeyTrends(@Query() dto: ReportFilterDto) {
    return this.reportsService.getKeyTrends(dto);
  }

  // USERS
  @Get('users')
  getUsersReport() {
    return this.reportsService.getUsersReport();
  }

  // APPLICANTS
  @Get('applicants')
  getApplicantsReport() {
    return this.reportsService.getApplicantsReport();
  }

  // EMPLOYERS
  @Get('employers')
  getEmployersReport() {
    return this.reportsService.getEmployersReport();
  }

  // JOBS
  @Get('jobs')
  getJobsReport(@Query() dto: ReportFilterDto) {
    return this.reportsService.getJobsReport(dto);
  }

  // APPLICATIONS
  @Get('applications')
  getApplicationsReport(@Query() dto: ReportFilterDto) {
    return this.reportsService.getApplicationsReport(dto);
  }

  // SHORTLISTS
  @Get('shortlists')
  getShortlistsReport(@Query() dto: ReportFilterDto) {
    return this.reportsService.getShortlistsReport(dto);
  }

  // INTERVIEWS
  @Get('interviews')
  getInterviewsReport(@Query() dto: ReportFilterDto) {
    return this.reportsService.getInterviewsReport(dto);
  }

  // SUBSCRIPTIONS
  @Get('subscriptions')
  getSubscriptionsReport(@Query() dto: ReportFilterDto) {
    return this.reportsService.getSubscriptionsReport(dto);
  }
}