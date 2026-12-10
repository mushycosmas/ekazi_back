 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Tools } from 'src/entities/tools.entity';
import { Repository, Not } from 'typeorm';

import { CreateToolDto } from './dto/create-tool.dto';
import { UpdateToolDto } from './dto/update-tool.dto';

@Injectable()
export class ToolsService {
  constructor(
    @InjectRepository(Tools)
    private readonly toolsRepository: Repository<Tools>,
  ) {}

  // CREATE
  async create(dto: CreateToolDto, userId: number) {
    const toolName = dto.tool_name.trim();

    const existing = await this.toolsRepository.findOne({
      where: {
        tool_name: toolName,
        hide: 0,
      },
    });

    if (existing) {
      throw new ConflictException('Tool already exists');
    }

    try {
      const tool = this.toolsRepository.create({
        tool_name: toolName,
        creator_id: userId,
        updator_id: userId,
        hide: 0,
        deleted_at: null,
      });

      const saved = await this.toolsRepository.save(tool);

      return {
        success: true,
        message: 'Tool created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create tool',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.toolsRepository
        .createQueryBuilder('tool')
        .select([
          'MIN(tool.id) AS id',
          'tool.tool_name AS tool_name',
        ])
        .where('tool.hide = :hide', { hide: 0 })
        .groupBy('tool.tool_name')
        .orderBy('id', 'DESC');

      const totalQuery = this.toolsRepository
        .createQueryBuilder('tool')
        .where('tool.hide = :hide', { hide: 0 });

      if (search?.trim()) {
        const keyword = `%${search.trim()}%`;

        query.andWhere('tool.tool_name LIKE :search', {
          search: keyword,
        });

        totalQuery.andWhere('tool.tool_name LIKE :search', {
          search: keyword,
        });
      }

      const totalResult = await totalQuery
        .select('COUNT(DISTINCT tool.tool_name)', 'count')
        .getRawOne();

      const total = Number(totalResult?.count || 0);

      const data = await query
        .offset((page - 1) * limit)
        .limit(limit)
        .getRawMany();

      return {
        success: true,
        message: 'Tools fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch tools',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const tool = await this.toolsRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!tool) {
      throw new NotFoundException('Tool not found');
    }

    return {
      success: true,
      message: 'Tool fetched successfully',
      data: tool,
    };
  }

  // UPDATE
  async update(id: number, dto: UpdateToolDto, userId: number) {
    const tool = await this.toolsRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!tool) {
      throw new NotFoundException('Tool not found');
    }

    if (dto.tool_name !== undefined) {
      const toolName = dto.tool_name.trim();

      const existing = await this.toolsRepository.findOne({
        where: {
          tool_name: toolName,
          hide: 0,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Tool already exists');
      }

      tool.tool_name = toolName;
    }

    tool.updator_id = userId;

    try {
      const updated = await this.toolsRepository.save(tool);

      return {
        success: true,
        message: 'Tool updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update tool',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId: number) {
    const tool = await this.toolsRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!tool) {
      throw new NotFoundException('Tool not found');
    }

    try {
      tool.hide = 1;
      tool.deleted_at = new Date();
      tool.updator_id = userId;

      const deleted = await this.toolsRepository.save(tool);

      return {
        success: true,
        message: 'Tool deleted successfully',
        data: deleted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete tool',
        error: error.message,
      });
    }
  }
}