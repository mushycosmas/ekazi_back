 import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NonUserApplicationsController } from './non-user-applications.controller';
import { NonUserApplicationsService } from './non-user-applications.service';

import { NonUserApplication } from 'src/entities/applicants/non-user-application.entity';
import { NonUserApplicationFile } from 'src/entities/applicants/non-user-application-file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NonUserApplication,
      NonUserApplicationFile,
    ]),
  ],
  controllers: [NonUserApplicationsController],
  providers: [NonUserApplicationsService],
  exports: [NonUserApplicationsService],
})
export class NonUserApplicationsModule {}