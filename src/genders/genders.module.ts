import { Module } from '@nestjs/common';
import { Genders } from 'src/entities/genders.entity';
import { GendersController } from './genders.controller';
import { GendersService } from './genders.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Genders,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [GendersController],
    providers: [GendersService],
})
export class GendersModule { }
