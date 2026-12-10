import { Module } from '@nestjs/common';
import { SoftwaresService } from './softwares.service';
import { SoftwaresController } from './softwares.controller';
import { Softwares } from 'src/entities/softwares.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
      imports: [TypeOrmModule.forFeature([
        Softwares,
        Users,
        PersonalAccessToken,
      ])],
  controllers: [SoftwaresController],
  providers: [SoftwaresService],
})
export class SoftwaresModule {}
