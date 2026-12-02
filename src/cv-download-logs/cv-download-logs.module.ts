 import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

 
import { CvDownloadLogsService } from './cv-download-logs.service';
import { CvDownloadLogsController } from './cv-download-logs.controller';
import { CvDownloadLog } from 'src/entities/cv-download-log.entity';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CvDownloadLog,
      Users,
      PersonalAccessToken,
    ]),
  ],

  controllers: [
    CvDownloadLogsController,
  ],

  providers: [
    CvDownloadLogsService,
  ],

  exports: [
    CvDownloadLogsService,
  ],
})
export class CvDownloadLogsModule {}