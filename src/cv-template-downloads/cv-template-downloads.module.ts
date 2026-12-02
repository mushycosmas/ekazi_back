 import {
  Module,
} from '@nestjs/common';

import {
  TypeOrmModule,
} from '@nestjs/typeorm';

import {
  CvTemplateDownload,
} from 'src/entities/cv-template-download.entity';

import {
  CvTemplateDownloadsController,
} from './cv-template-downloads.controller';

import {
  CvTemplateDownloadsService,
} from './cv-template-downloads.service';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CvTemplateDownload,
      Users,
      PersonalAccessToken,
    ]),
  ],

  controllers: [
    CvTemplateDownloadsController,
  ],

  providers: [
    CvTemplateDownloadsService,
  ],

  exports: [
    CvTemplateDownloadsService,
  ],
})
export class CvTemplateDownloadsModule {}