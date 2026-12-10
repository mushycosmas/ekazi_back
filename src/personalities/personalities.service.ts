 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Personalities } from 'src/entities/personalities.entity';
import { CreatePersonalityDto } from './dto/create-personality.dto';
import { UpdatePersonalityDto } from './dto/update-personality.dto';

@Injectable()
export class PersonalitiesService {
  constructor(
    @InjectRepository(Personalities)
    private readonly personalityRepository: Repository<Personalities>,
  ) {}

  // CREATE
  async create(dto: CreatePersonalityDto, userId: number) {
    try {
      const name = dto.personality_name.trim();

      const existing = await this.personalityRepository
        .createQueryBuilder('personality')
        .where(
          'LOWER(personality.personality_name) = LOWER(:name)',
          { name },
        )
        .andWhere('personality.hide = :hide', { hide: false })
        .getOne();

      if (existing) {
        throw new ConflictException('Personality already exists');
      }

      const personality = this.personalityRepository.create({
        personality_name: name,
        creator_id: userId,
        updator_id: userId,
        hide: false,
        deleted_at: null,
      });

      const saved = await this.personalityRepository.save(personality);

      return {
        success: true,
        message: 'Personality created successfully',
        data: saved,
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create personality',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, page);
      limit = Math.max(1, Math.min(limit, 100));

      const query = this.personalityRepository
        .createQueryBuilder('personality')
        .select([
          'personality.id',
          'personality.personality_name',
        ])
        .where('personality.hide = :hide', { hide: false })
        .orderBy('personality.id', 'DESC');

      if (search) {
        query.andWhere(
          'personality.personality_name LIKE :search',
          { search: `%${search}%` },
        );
      }

      const [personalities, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Personalities fetched successfully',
        data: personalities.map((item) => ({
          id: item.id,
          name: item.personality_name,
        })),
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch personalities',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const personality = await this.personalityRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!personality) {
      throw new NotFoundException(
        `Personality with ID ${id} not found`,
      );
    }

    return {
      success: true,
      message: 'Personality fetched successfully',
      data: personality,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdatePersonalityDto,
    userId: number,
  ) {
    try {
      const personality = await this.personalityRepository.findOne({
        where: {
          id,
          hide: false,
        },
      });

      if (!personality) {
        throw new NotFoundException(
          `Personality with ID ${id} not found`,
        );
      }

      if (dto.personality_name !== undefined) {
        const name = dto.personality_name.trim();

        const existing = await this.personalityRepository
          .createQueryBuilder('personality')
          .where(
            'LOWER(personality.personality_name) = LOWER(:name)',
            { name },
          )
          .andWhere('personality.id != :id', { id })
          .andWhere('personality.hide = :hide', { hide: false })
          .getOne();

        if (existing) {
          throw new ConflictException('Personality already exists');
        }

        personality.personality_name = name;
      }

      personality.updator_id = userId;

      const updated = await this.personalityRepository.save(personality);

      return {
        success: true,
        message: 'Personality updated successfully',
        data: updated,
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update personality',
        error: error.message,
      });
    }
  }

  // DELETE (SOFT DELETE)
  async remove(id: number, userId: number) {
    try {
      const personality = await this.personalityRepository.findOne({
        where: {
          id,
          hide: false,
        },
      });

      if (!personality) {
        throw new NotFoundException(
          `Personality with ID ${id} not found`,
        );
      }

      personality.hide = true;
      personality.deleted_at = new Date();
      personality.updator_id = userId;

      await this.personalityRepository.save(personality);

      return {
        success: true,
        message: 'Personality deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete personality',
        error: error.message,
      });
    }
  }
}