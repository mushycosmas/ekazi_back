import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';

import { Proficiencies } from 'src/entities/proficiencies.entity';
import { CreateProficiencyDto } from './dto/create-proficiency.dto';
import { UpdateProficiencyDto } from './dto/update-proficiency.dto';

@Injectable()
export class ProficienciesService {
  constructor(
    @InjectRepository(Proficiencies)
    private readonly proficiencyRepository: Repository<Proficiencies>,
  ) {}

  // CREATE
  async create(dto: CreateProficiencyDto) {
    try {
      const proficiencyName = dto.proficiency_name.trim();

      const existing = await this.proficiencyRepository.findOne({
        where: {
          proficiency_name: proficiencyName,
          hide: false,
        },
      });

      if (existing) {
        throw new ConflictException('Proficiency already exists');
      }

      const proficiency = this.proficiencyRepository.create({
        proficiency_name: proficiencyName,
        hide: false,
      });

      const saved = await this.proficiencyRepository.save(proficiency);

      return {
        success: true,
        message: 'Proficiency created successfully',
        data: {
          id: saved.id,
          name: saved.proficiency_name,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create proficiency',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.proficiencyRepository
        .createQueryBuilder('proficiency')
        .select([
          'proficiency.id',
          'proficiency.proficiency_name',
        ])
        .where('proficiency.hide = :hide', { hide: false })
        .orderBy('proficiency.id', 'DESC');

      if (search?.trim()) {
        query.andWhere(
          'proficiency.proficiency_name LIKE :search',
          { search: `%${search.trim()}%` },
        );
      }

      const [proficiencies, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const data = proficiencies.map((item) => ({
        id: item.id,
        name: item.proficiency_name,
      }));

      return {
        success: true,
        message: 'Proficiencies fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch proficiencies',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const proficiency = await this.proficiencyRepository.findOne({
      where: { id, hide: false },
    });

    if (!proficiency) {
      throw new NotFoundException('Proficiency not found');
    }

    return {
      success: true,
      message: 'Proficiency fetched successfully',
      data: {
        id: proficiency.id,
        name: proficiency.proficiency_name,
      },
    };
  }

  // UPDATE
  async update(id: number, dto: UpdateProficiencyDto) {
    const proficiency = await this.proficiencyRepository.findOne({
      where: { id, hide: false },
    });

    if (!proficiency) {
      throw new NotFoundException('Proficiency not found');
    }

    if (dto.proficiency_name !== undefined) {
      const proficiencyName = dto.proficiency_name.trim();

      const existing = await this.proficiencyRepository.findOne({
        where: {
          proficiency_name: proficiencyName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Proficiency already exists');
      }

      proficiency.proficiency_name = proficiencyName;
    }

    try {
      const updated = await this.proficiencyRepository.save(proficiency);

      return {
        success: true,
        message: 'Proficiency updated successfully',
        data: {
          id: updated.id,
          name: updated.proficiency_name,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update proficiency',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number) {
    const proficiency = await this.proficiencyRepository.findOne({
      where: { id, hide: false },
    });

    if (!proficiency) {
      throw new NotFoundException('Proficiency not found');
    }

    try {
      proficiency.hide = true;
      await this.proficiencyRepository.save(proficiency);

      return {
        success: true,
        message: 'Proficiency deleted successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete proficiency',
        error: error.message,
      });
    }
  }
}