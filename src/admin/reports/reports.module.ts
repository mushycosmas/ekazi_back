 import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
   imports: [
          TypeOrmModule.forFeature([
              Users,
          
              PersonalAccessToken,
            
  
          ]),
  
      ],
  controllers: [
    ReportsController,
  ],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}