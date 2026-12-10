import { Module } from '@nestjs/common';
import { Personalities } from 'src/entities/personalities.entity';
import { PersonalitiesController } from './personalities.controller';
import { PersonalitiesService } from './personalities.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Personalities,
            Users,
            PersonalAccessToken,
        ]),
    ],
    controllers: [PersonalitiesController],
    providers: [PersonalitiesService],
})
export class PersonalitiesModule { }
