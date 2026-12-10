import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';

import { Knowledge } from 'src/entities/knowledge.entity';
import { CreateKnowledgeDto } from './dto/create-knowledge.dto';
import { UpdateKnowledgeDto } from './dto/update-knowledge.dto';

@Injectable()
export class KnowledgeService {
  constructor(
    @InjectRepository(Knowledge)
    private readonly knowledgeRepository: Repository<Knowledge>,
  ) {}

  // CREATE
  async create(dto: CreateKnowledgeDto, userId?: number) {
    try {
      const knowledgeName = dto.knowledge_name.trim();

      const existing = await this.knowledgeRepository.findOne({
        where: {
          knowledge_name: knowledgeName,
          hide: false,
        },
      });

      if (existing) {
        throw new ConflictException('Knowledge already exists');
      }

      const knowledge = this.knowledgeRepository.create({
        knowledge_name: knowledgeName,
        creator_id: userId ?? null,
        updator_id: userId ?? null,
        hide: false,
      });

      const saved = await this.knowledgeRepository.save(knowledge);

      return {
        success: true,
        message: 'Knowledge created successfully',
        data: {
          id: saved.id,
          name: saved.knowledge_name,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create knowledge',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.knowledgeRepository
        .createQueryBuilder('knowledge')
        .select([
          'knowledge.id',
          'knowledge.knowledge_name',
        ])
        .where('knowledge.hide = :hide', { hide: false })
        .orderBy('knowledge.id', 'DESC');

      if (search?.trim()) {
        query.andWhere(
          'knowledge.knowledge_name LIKE :search',
          { search: `%${search.trim()}%` },
        );
      }

      const [knowledge, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const data = knowledge.map((item) => ({
        id: item.id,
        name: item.knowledge_name,
      }));

      return {
        success: true,
        message: 'Knowledge fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch knowledge',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const knowledge = await this.knowledgeRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!knowledge) {
      throw new NotFoundException('Knowledge not found');
    }

    return {
      success: true,
      message: 'Knowledge fetched successfully',
      data: {
        id: knowledge.id,
        name: knowledge.knowledge_name,
      },
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateKnowledgeDto,
    userId?: number,
  ) {
    const knowledge = await this.knowledgeRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!knowledge) {
      throw new NotFoundException('Knowledge not found');
    }

    if (dto.knowledge_name !== undefined) {
      const knowledgeName = dto.knowledge_name.trim();

      const existing = await this.knowledgeRepository.findOne({
        where: {
          knowledge_name: knowledgeName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Knowledge already exists');
      }

      knowledge.knowledge_name = knowledgeName;
    }

    try {
      knowledge.updator_id = userId ?? null;

      const updated = await this.knowledgeRepository.save(knowledge);

      return {
        success: true,
        message: 'Knowledge updated successfully',
        data: {
          id: updated.id,
          name: updated.knowledge_name,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update knowledge',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId?: number) {
    const knowledge = await this.knowledgeRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!knowledge) {
      throw new NotFoundException('Knowledge not found');
    }

    try {
      knowledge.hide = true;
      knowledge.updator_id = userId ?? null;

      await this.knowledgeRepository.save(knowledge);

      return {
        success: true,
        message: 'Knowledge deleted successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete knowledge',
        error: error.message,
      });
    }
  }
}