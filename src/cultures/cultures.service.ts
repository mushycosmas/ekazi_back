 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cultures } from 'src/entities/cultures.entity';
import { Repository, Not } from 'typeorm';

import { CreateCultureDto } from './dto/create-culture.dto';
import { UpdateCultureDto } from './dto/update-culture.dto';

@Injectable()
export class CulturesService {
  constructor(
    @InjectRepository(Cultures)
    private readonly cultureRepository: Repository<Cultures>,
  ) {}

  // CREATE
  async create(dto: CreateCultureDto, userId: number) {
    const cultureName = dto.culture_name.trim();

    const existing = await this.cultureRepository.findOne({
      where: {
        culture_name: cultureName,
        hide: false,
      },
    });

    if (existing) {
      throw new ConflictException('Culture already exists');
    }

    try {
      const culture = this.cultureRepository.create({
        culture_name: cultureName,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.cultureRepository.save(culture);

      return {
        success: true,
        message: 'Culture created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create culture',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.cultureRepository
        .createQueryBuilder('culture')
        .select([
          'MIN(culture.id) AS id',
          'culture.culture_name AS culture_name',
        ])
        .where('culture.hide = :hide', { hide: false })
        .andWhere('culture.culture_name IS NOT NULL')
        .groupBy('culture.culture_name')
        .orderBy('id', 'DESC');

      if (search?.trim()) {
        query.andWhere('culture.culture_name LIKE :search', {
          search: `%${search.trim()}%`,
        });
      }

      const totalQuery = this.cultureRepository
        .createQueryBuilder('culture')
        .where('culture.hide = :hide', { hide: false })
        .andWhere('culture.culture_name IS NOT NULL');

      if (search?.trim()) {
        totalQuery.andWhere('culture.culture_name LIKE :search', {
          search: `%${search.trim()}%`,
        });
      }

      const totalResult = await totalQuery
        .select('COUNT(DISTINCT culture.culture_name)', 'count')
        .getRawOne();

      const total = Number(totalResult?.count || 0);

      const data = await query
        .offset((page - 1) * limit)
        .limit(limit)
        .getRawMany();

      return {
        success: true,
        message: 'Cultures fetched successfully',
        data,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch cultures',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const culture = await this.cultureRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!culture) {
      throw new NotFoundException('Culture not found');
    }

    return {
      success: true,
      message: 'Culture fetched successfully',
      data: culture,
    };
  }

  // UPDATE
  async update(id: number, dto: UpdateCultureDto, userId: number) {
    const culture = await this.cultureRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!culture) {
      throw new NotFoundException('Culture not found');
    }

    if (dto.culture_name !== undefined) {
      const cultureName = dto.culture_name.trim();

      const existing = await this.cultureRepository.findOne({
        where: {
          culture_name: cultureName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Culture already exists');
      }

      culture.culture_name = cultureName;
    }

    culture.updator_id = userId;

    try {
      const updated = await this.cultureRepository.save(culture);

      return {
        success: true,
        message: 'Culture updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update culture',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId: number) {
    const culture = await this.cultureRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!culture) {
      throw new NotFoundException('Culture not found');
    }

    try {
      culture.hide = true;
      culture.updator_id = userId;

      const deleted = await this.cultureRepository.save(culture);

      return {
        success: true,
        message: 'Culture deleted successfully',
        data: deleted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete culture',
        error: error.message,
      });
    }
  }
}