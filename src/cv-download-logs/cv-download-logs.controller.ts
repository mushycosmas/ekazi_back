 import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

 import type { Request } from 'express';

import { CvDownloadLogsService } from './cv-download-logs.service';
import { CreateCvDownloadLogDto } from './dto/create-cv-download-log.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';

@Controller('applicant/cv')
export class CvDownloadLogsController {
  constructor(
    private readonly cvDownloadLogsService:
      CvDownloadLogsService,
  ) {}

  @Post('pdf/download-logs')
    @UseGuards(SanctumGuard)
  async create(
    @Body() dto: CreateCvDownloadLogDto,
    @Req() req: Request,
  ) {
    return this.cvDownloadLogsService.create(
      dto,
      req,
    );
  }
}