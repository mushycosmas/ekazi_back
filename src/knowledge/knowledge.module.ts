import { Module } from '@nestjs/common';
import { Knowledge } from 'src/entities/knowledge.entity';
import { KnowledgeService } from './knowledge.service';
import { KnowledgeController } from './knowledge.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({
    imports: [TypeOrmModule.forFeature([
        Knowledge,
        Users,
        PersonalAccessToken,
    ])],
    controllers: [KnowledgeController],
    providers: [KnowledgeService],
})
export class KnowledgeModule { }
