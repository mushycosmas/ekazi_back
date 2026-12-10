import { Module } from '@nestjs/common';
import { LanguagesReadsService } from './languages-reads.service';
import { LanguageReadsController } from './language-reads.controller';
import { LanguageReads } from 'src/entities/language-reads.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        LanguageReads,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [LanguageReadsController],
    providers: [LanguagesReadsService],
})
export class LanguageReadsModule { }
