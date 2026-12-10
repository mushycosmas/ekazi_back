import { Module } from '@nestjs/common';
import { Majors } from 'src/entities/majors.entity';
import { MajorsController } from './majors.controller';
import { MajorsService } from './majors.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Majors,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [MajorsController],
    providers: [MajorsService],
})
export class MajorsModule { }
