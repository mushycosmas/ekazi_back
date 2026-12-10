import { Module } from '@nestjs/common';
import { SalaryRanges } from 'src/entities/salary-ranges.entity';
import { SalaryRangesController } from './salary-ranges.controller';
import { SalaryRangesService } from './salary-ranges.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        SalaryRanges,
        Users,
        PersonalAccessToken
    ])],
    controllers: [SalaryRangesController],
    providers: [SalaryRangesService],
})
export class SalaryRangesModule { }
