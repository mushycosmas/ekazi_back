import { Module } from '@nestjs/common';
import { ToolsController } from './tools.controller';
import { ToolsService } from './tools.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tools } from 'src/entities/tools.entity';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Tools,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [ToolsController],
    providers: [ToolsService],
})
export class ToolsModule { }
