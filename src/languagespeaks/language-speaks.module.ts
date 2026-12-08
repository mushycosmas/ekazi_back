import { Module } from '@nestjs/common';
import { LanguageSpeaksService } from './language-speaks.service';
import { LanguageSpeaksController } from './language-speaks.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LanguageSpeaks } from 'src/entities/language-speaks.entity';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
      imports: [TypeOrmModule.forFeature([
        LanguageSpeaks,
        Users,
        PersonalAccessToken,
      ])],
  controllers: [LanguageSpeaksController],
  providers: [LanguageSpeaksService],
})
export class LanguageSpeaksModule {}
