import { Module } from '@nestjs/common';
import { Proficiencies } from 'src/entities/proficiencies.entity';
import { ProficienciesController } from './proficiencies.controller';
import { ProficienciesService } from './proficiencies.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Proficiencies,
            Users,
            PersonalAccessToken,
        ]),
    ],
    controllers: [ProficienciesController],
    providers: [ProficienciesService],
})
export class ProficienciesModule { }
