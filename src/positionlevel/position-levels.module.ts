import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PositionLevelsController } from './position-levels.controller';
import { PositionLevelsService } from './position-levels.service';
import { PositionLevels } from 'src/entities/position-levels.entity';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
      imports: [TypeOrmModule.forFeature([
        PositionLevels,
        Users,
        PersonalAccessToken,
      ])],
  controllers: [PositionLevelsController],
  providers: [PositionLevelsService],
})
export class PositionLevelsModule {}
