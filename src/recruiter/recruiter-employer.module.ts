 import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Clients } from 'src/client/clients.entity';
import { ClientEmail } from 'src/client/entities/client-email.entity';
import { ClientPhone } from 'src/client/entities/client-phones.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';
import { Role } from 'src/entities/role.entity';
import { Users } from 'src/entities/users.entity';
import { MailModule } from 'src/mail/mail.module';
import { RecruiterEmployersController } from './recruiter-employer.controller';
import { RecruiterEmployersService } from './recruiter-employer.service';
import { ClientAddress } from 'src/client/entities/client-address.entity';
import { ClientDescription } from 'src/client/entities/client-descriptions.entity';
import { Jobs } from 'src/jobs/entities/job.entity';
import { ApplicantApplication } from 'src/entities/applicants/applicant-applicantions.entity';
import { EmployerModule } from 'src/employer/employer.module';
import { EmployerJobsService } from 'src/employer/services/employer-jobs.service';
import { ApplicantModule } from 'src/applicants/applicant.module';

 

@Module({
  imports: [

    TypeOrmModule.forFeature([
      Users,
      Clients,
      ClientEmail,
      ClientPhone,
      ClientAddress,
      ClientDescription,
      Role,
      PersonalAccessToken,
      Jobs,
      ApplicantApplication,
      
    ]),

    MailModule,
    EmployerModule,
    ApplicantModule,


  ],

  controllers: [
    RecruiterEmployersController,
  ],

  providers: [
    RecruiterEmployersService,
  ],

  exports: [
    RecruiterEmployersService,
  ],
})
export class RecruiterEmployersModule {}