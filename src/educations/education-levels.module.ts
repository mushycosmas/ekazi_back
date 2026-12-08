import { Module } from '@nestjs/common';
import { EducationLevels } from 'src/entities/education-levels.entity';
import { EducationLevelsController } from './education-levels.controller';
import { EducationLevelsService } from './education-levels.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        EducationLevels,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [EducationLevelsController],
    providers: [EducationLevelsService],
})
export class EducationLevelsModule { }
