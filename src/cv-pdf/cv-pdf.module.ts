
import { Module } from '@nestjs/common';

import { CvPdfController } from './cv-pdf.controller';
import { CvPdfService } from './cv-pdf.service';
import { Users } from 'src/entities/users.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';
import { CvPdf } from 'src/entities/cv-pdf.entity';
import { CoverLetterPdf } from 'src/entities/cover-letter-pdf.entity';
import { Applicants } from 'src/entities/applicants/applicants.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Users,
            PersonalAccessToken,
            CvPdf,
            CoverLetterPdf,
            Applicants,

        ]),

    ],
    controllers: [
        CvPdfController,

    ],
    providers: [
        CvPdfService,
    ],
    exports: [
        CvPdfService,
    ],
})
export class CvPdfModule { }
