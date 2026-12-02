import {
    Body,
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { CvDownloadLogsService } from './cv-download-logs.service';
import { CreateCvDownloadLogDto } from './dto/create-cv-download-log.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';

@Controller('applicant/cv')
@UseGuards(SanctumGuard)
export class CvDownloadLogsController {
    constructor(
        private readonly cvDownloadLogsService: CvDownloadLogsService,
    ) { }

    /**
     * Create CV download log
     */
    @Post('pdf/download-logs')
    async create(
        @Body() dto: CreateCvDownloadLogDto,
        @Req() req: Request,
    ) {
        return this.cvDownloadLogsService.create(
            dto,
            req,
        );
    }

    /**
     * Get all CV download logs
     */
    @Get('pdf/download-logs')
    async findAll() {
        return this.cvDownloadLogsService.findAll();
    }

    /**
     * Get one CV download log
     */
    @Get('pdf/download-logs/:id')
    async findOne(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.cvDownloadLogsService.findOne(id);
    }

    /**
     * Get CV download logs by country
     */
    @Get('pdf/download-logs/country/:country')
    async findByCountry(
        @Param('country') country: string,
    ) {
        return this.cvDownloadLogsService.findByCountry(
            country,
        );
    }

    /**
     * Get CV download logs by day
     */
    @Get('pdf/download-logs/day/:day')
    async findByDay(
        @Param('day', ParseIntPipe) day: number,
    ) {
        return this.cvDownloadLogsService.findByDay(
            day,
        );
    }
}