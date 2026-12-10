import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Positions } from 'src/entities/positions.entity';
import { Repository, Not } from 'typeorm';

import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';

@Injectable()
export class PositionsService {
  constructor(
    @InjectRepository(Positions)
    private readonly positionRepository: Repository<Positions>,
  ) {}

  // GENERATE SLUG
  private generateSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // CREATE
  async create(dto: CreatePositionDto, userId: number) {
    const positionName = dto.position_name.trim();

    const existing = await this.positionRepository.findOne({
      where: {
        position_name: positionName,
      },
    });

    if (existing) {
      throw new ConflictException('Position already exists');
    }

    try {
      const position = this.positionRepository.create({
        position_name: positionName,
        slug: this.generateSlug(positionName),
        industry_id: dto.industry_id ?? null,
        creator_id: userId,
        updator_id: userId,
        hide: 0,
        deleted_at: null,
      });

      const saved = await this.positionRepository.save(position);

      return {
        success: true,
        message: 'Position created successfully',
        data: saved,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Position name or slug already exists');
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create position',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.positionRepository
        .createQueryBuilder('position')
        .select([
          'position.id',
          'position.position_name',
          'position.slug',
          'position.industry_id',
        ])
        .where('position.hide = :hide', { hide: 0 })
        .orderBy('position.id', 'DESC');

      const totalQuery = this.positionRepository
        .createQueryBuilder('position')
        .where('position.hide = :hide', { hide: 0 });

      if (search?.trim()) {
        const keyword = `%${search.trim()}%`;

        query.andWhere('position.position_name LIKE :search', {
          search: keyword,
        });

        totalQuery.andWhere('position.position_name LIKE :search', {
          search: keyword,
        });
      }

      const [positions, total] = await Promise.all([
        query
          .skip((page - 1) * limit)
          .take(limit)
          .getMany(),
        totalQuery.getCount(),
      ]);

      const data = positions.map((position) => ({
        id: position.id,
        name: position.position_name,
        slug: position.slug,
        industry_id: position.industry_id,
      }));

      return {
        success: true,
        message: 'Positions fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch positions',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const position = await this.positionRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    return {
      success: true,
      message: 'Position fetched successfully',
      data: position,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdatePositionDto,
    userId: number,
  ) {
    const position = await this.positionRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    if (dto.position_name !== undefined) {
      const positionName = dto.position_name.trim();

      const existing = await this.positionRepository.findOne({
        where: {
          position_name: positionName,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Position already exists');
      }

      position.position_name = positionName;
      position.slug = this.generateSlug(positionName);
    }

    if (dto.industry_id !== undefined) {
      position.industry_id = dto.industry_id;
    }

    position.updator_id = userId;

    try {
      const updated = await this.positionRepository.save(position);

      return {
        success: true,
        message: 'Position updated successfully',
        data: updated,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Position name or slug already exists');
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update position',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId: number) {
    const position = await this.positionRepository.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    try {
      position.hide = 1;
      position.deleted_at = new Date();
      position.updator_id = userId;

      const deleted = await this.positionRepository.save(position);

      return {
        success: true,
        message: 'Position deleted successfully',
        data: deleted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete position',
        error: error.message,
      });
    }
  }
}