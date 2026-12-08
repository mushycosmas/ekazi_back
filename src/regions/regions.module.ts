import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Regions } from 'src/entities/regions.entity';
import { RegionsController } from './regions.controller';
import { RegionsService } from './regions.service';
import { Countries } from 'src/entities/countries.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Regions,
        Countries,
    ])],
    controllers: [RegionsController],
    providers: [RegionsService],
})
export class RegionsModule { }
