import { Module } from '@nestjs/common';
import { Colleges } from 'src/entities/colleges.entity';
import { CollegesController } from './colleges.controller';
import { CollegesService } from './colleges.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Colleges,
        Users,
        PersonalAccessToken
    ])],
    controllers: [CollegesController],
    providers: [CollegesService],
})
export class CollegesModule { }
