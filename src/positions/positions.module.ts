import { Module } from '@nestjs/common';
import { Positions } from 'src/entities/positions.entity';
import { PositionsController } from './positions.controller';
import { PositionsService } from './positions.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Positions,
            Users,
            PersonalAccessToken,
        ]),
    ],
    controllers: [PositionsController],
    providers: [PositionsService],
})
export class PositionsModule { }
