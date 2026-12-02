import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';

import {
    CvTemplateDownloadsService,
} from './cv-template-downloads.service';

import {
    CreateCvTemplateDownloadDto,
} from './dto/create-cv-template-download.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';

@Controller('applicant/cv-template-downloads')
export class CvTemplateDownloadsController {
    constructor(
        private readonly service: CvTemplateDownloadsService,
    ) { }

    /**
     * Create template download record
     */
    @Post('increment-donwloads')
    @UseGuards(SanctumGuard)
    async increment(
        @Body()
        dto: CreateCvTemplateDownloadDto,
    ) {
        return this.service.increment(dto);
    }

    @Post('increment-view')
    async incrementView(
        @Body('template_id') templateId: number,
    ) {
        return this.service.incrementView(
            Number(templateId),
        );
    }
    /**
     * Get total downloads
     */
    @Get('total')
    async getTotalDownloads() {
        return this.service.getTotalDownloads();
    }

    /**
     * Get all templates
     */
    @Get('templates')
    async findAll() {
        return this.service.findAll();
    }

    /**
     * Get template by template_id
     */
    @Get('templates/:templateId')
    async findByTemplateId(
        @Param(
            'templateId',
            ParseIntPipe,
        )
        templateId: number,
    ) {
        return this.service.findByTemplateId(
            templateId,
        );
    }

    /**
     * Get record by database ID
     */
    @Get(':id')
    async findOne(
        @Param(
            'id',
            ParseIntPipe,
        )
        id: number,
    ) {
        return this.service.findOne(id);
    }

    /**
     * Reset template count
     */
    @Patch(
        'templates/:templateId/reset',
    )
    async resetCount(
        @Param(
            'templateId',
            ParseIntPipe,
        )
        templateId: number,
    ) {
        return this.service.resetCount(
            templateId,
        );
    }

    /**
     * Delete record
     */
    @Delete(':id')
    async remove(
        @Param(
            'id',
            ParseIntPipe,
        )
        id: number,
    ) {
        return this.service.remove(id);
    }
}