import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LanguageWrites } from 'src/entities/language-writes.entity';
import { LanguageWritesController } from './language-writes.controller';
import { LanguageWritesService } from './language-writes.service';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            LanguageWrites,
            Users,
            PersonalAccessToken
        ]),
    ],

    controllers: [LanguageWritesController,],
    providers: [
        LanguageWritesService,
    ],

    exports: [
        LanguageWritesService,],
})
export class LanguageWritesModule { }
