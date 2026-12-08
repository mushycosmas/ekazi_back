import { Module } from '@nestjs/common';
import { IndustriesController } from './industries.controller';
import { Industries } from 'src/entities/industries.entity';
import { IndustriesService } from './industries.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Industries,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [IndustriesController],
    providers: [IndustriesService],
})
export class IndustriesModule { }
