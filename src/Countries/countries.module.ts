import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Countries } from 'src/entities/countries.entity';
import { CountriesController } from './countries.controller';
import { CountriesService } from './countries.service';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Countries,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [CountriesController],
    providers: [CountriesService],
})
export class CountriesModule { }
