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
    ]),

    MailModule,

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