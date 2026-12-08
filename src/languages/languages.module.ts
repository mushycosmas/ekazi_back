import { Module } from '@nestjs/common';
import { Languages } from 'src/entities/languages.entity';
import { LanguagesService } from './languages.service';
import { LanguagesController } from './languages.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Languages,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [LanguagesController],
    providers: [LanguagesService],
})
export class LanguagesModule { }
