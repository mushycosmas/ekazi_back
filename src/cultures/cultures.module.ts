import { Module } from '@nestjs/common';
import { Cultures } from 'src/entities/cultures.entity';
import { CulturesController } from './cultures.controller';
import { CulturesService } from './cultures.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
      imports: [TypeOrmModule.forFeature([
        Cultures,
        Users,
        PersonalAccessToken,
      ])],
  controllers: [CulturesController],
  providers: [CulturesService],
})
export class CulturesModule {}
