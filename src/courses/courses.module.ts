import { Module } from '@nestjs/common';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { Courses } from 'src/entities/courses.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Courses,
        Users,
        PersonalAccessToken,

    ])],
    controllers: [CoursesController],
    providers: [CoursesService],
})
export class CoursesModule { }
