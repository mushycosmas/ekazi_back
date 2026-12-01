import {
    Body,
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Res,
    UseGuards,
} from '@nestjs/common';

import type { Response } from 'express';

import { CvPdfService } from './cv-pdf.service';
import { CreateCvPdfDto } from './dto/create-cv-pdf.dto';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { CreateCoverLetterPdfDto } from './dto/create-cover-letter-pdf.dto';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Users } from 'src/entities/users.entity';

@Controller('applicant')
export class CvPdfController {

    constructor(
        private readonly cvPdfService: CvPdfService,
    ) { }

    /**
     * ==========================================
     * DOWNLOAD CURRENT USER CV PDF
     *
     * GET /api/applicant/cv/pdf
     * ==========================================
     */
    @Get('cv/pdf')
    @UseGuards(SanctumGuard)
    async downloadCvPdf(
        @CurrentUser() user: Users,
    ) {
        const applicantId = Number(user.id);

        return this.cvPdfService.downloadCvPdf(applicantId);
    }


    /**
     * ==========================================
     * DOWNLOAD CURRENT USER COVER LETTER PDF
     *
     * GET /api/applicant/cover-letter/pdf
     * ==========================================
     */
    @Get('cover-letter/pdf')
    @UseGuards(SanctumGuard)
    async downloadCoverLetterPdf(
        @CurrentUser() user: Users,
    ) {
        const applicantId = Number(user.id);

        return this.cvPdfService.downloadCoverLetterPdf(applicantId);
    }

    @Get('cv/pdf/:fileName')
    async downloadFile(
        @Param('fileName') fileName: string,
        @Res() res: Response,
    ) {
        const filePath =
            this.cvPdfService.getFilePath(
                fileName,
            );

        return res.download(
            filePath,
            fileName,
        );
    }


    @Post('cv/pdf')
    @UseGuards(SanctumGuard)
    async generatePdf(
        @Body()
        body: {
            template: string;
            name: string;
            applicantId?: number;
            watermark?: boolean;
            logoBase64?: string;
            watermarkBase64?: string;
        },
    ) {

        /**
         * Use current logged-in applicant
         * if applicantId is not supplied.
         */
        const applicantId =
            body.applicantId;

        if (!body.template) {
            return {
                success: false,
                message: 'CV HTML template is required',
            };
        }

        if (!body.name) {
            return {
                success: false,
                message: 'CV name is required',
            };
        }

        if (!applicantId) {
            return {
                success: false,
                message:
                    'Applicant ID could not be determined',
            };
        }

        return this.cvPdfService.createPdf({
            template: body.template,

            name: body.name,

            applicantId: Number(
                applicantId,
            ),

            watermark:
                body.watermark ?? true,

            logoBase64:
                body.logoBase64 ?? '',

            watermarkBase64:
                body.watermarkBase64 ?? '',
        });
    }
    @Post('cover-letter/pdf')
    @UseGuards(SanctumGuard)
    async generateCoverLetterPdf(
        @Body()
        body: {
            template: string;
            name: string;
            applicantId?: number;
            watermark?: boolean;
            logoBase64?: string;
            watermarkBase64?: string;
        },
    ) {

        /**
         * Use current logged-in applicant
         * if applicantId is not supplied.
         */
        const applicantId =
            body.applicantId;

        if (!body.template) {
            return {
                success: false,
                message: 'CV HTML template is required',
            };
        }

        if (!body.name) {
            return {
                success: false,
                message: 'CV name is required',
            };
        }

        if (!applicantId) {
            return {
                success: false,
                message:
                    'Applicant ID could not be determined',
            };
        }

        return this.cvPdfService.createCoverLetterPdf({
            template: body.template,

            name: body.name,

            applicantId: Number(
                applicantId,
            ),

            watermark:
                body.watermark ?? true,

            logoBase64:
                body.logoBase64 ?? '',

            watermarkBase64:
                body.watermarkBase64 ?? '',
        });
    }



    @Get('cover-letter/pdf/:fileName')
    async downloadCoverLetter(
        @Param('fileName') fileName: string,
        @Res() res: Response,
    ) {
        const filePath =
            this.cvPdfService.getFilePath(
                fileName,
            );

        return res.download(
            filePath,
            fileName,
        );
    }


}
