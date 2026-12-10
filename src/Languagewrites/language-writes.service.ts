 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LanguageWrites } from 'src/entities/language-writes.entity';

import { CreateLanguageWriteDto } from './dto/create-language-write.dto';
import { UpdateLanguageWriteDto } from './dto/update-language-write.dto';

@Injectable()
export class LanguageWritesService {
  constructor(
    @InjectRepository(LanguageWrites)
    private readonly repository: Repository<LanguageWrites>,
  ) {}

  // CREATE
  async create(dto: CreateLanguageWriteDto, userId: number) {
    try {
      const name = dto.write_ability.trim();

      const existing = await this.repository
        .createQueryBuilder('language')
        .where('LOWER(language.write_ability) = LOWER(:name)', { name })
        .andWhere('language.hide = :hide', { hide: false })
        .getOne();

      if (existing) {
        throw new ConflictException(
          'Language write ability already exists',
        );
      }

      const language = this.repository.create({
        write_ability: name,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.repository.save(language);

      return {
        success: true,
        message: 'Language write created successfully',
        data: {
          id: saved.id,
          name: saved.write_ability,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create language write',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, page);
      limit = Math.max(1, Math.min(limit, 100));

      const query = this.repository
        .createQueryBuilder('language')
        .where('language.hide = :hide', { hide: false })
        .orderBy('language.id', 'DESC');

      if (search) {
        query.andWhere(
          'language.write_ability LIKE :search',
          { search: `%${search}%` },
        );
      }

      const [languages, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Language writes fetched successfully',
        data: languages.map((item) => ({
          id: item.id,
          name: item.write_ability,
        })),
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch language writes',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const language = await this.repository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!language) {
      throw new NotFoundException(
        `Language write with ID ${id} not found`,
      );
    }

    return {
      success: true,
      message: 'Language write fetched successfully',
      data: {
        id: language.id,
        name: language.write_ability,
      },
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateLanguageWriteDto,
    userId: number,
  ) {
    try {
      const language = await this.repository.findOne({
        where: {
          id,
          hide: false,
        },
      });

      if (!language) {
        throw new NotFoundException(
          `Language write with ID ${id} not found`,
        );
      }

      if (dto.write_ability !== undefined) {
        const name = dto.write_ability.trim();

        const existing = await this.repository
          .createQueryBuilder('language')
          .where('LOWER(language.write_ability) = LOWER(:name)', { name })
          .andWhere('language.id != :id', { id })
          .andWhere('language.hide = :hide', { hide: false })
          .getOne();

        if (existing) {
          throw new ConflictException(
            'Language write ability already exists',
          );
        }

        language.write_ability = name;
      }

      language.updator_id = userId;

      const updated = await this.repository.save(language);

      return {
        success: true,
        message: 'Language write updated successfully',
        data: {
          id: updated.id,
          name: updated.write_ability,
        },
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
        message: 'Failed to update language write',
        error: error.message,
      });
    }
  }

  // DELETE (SOFT DELETE)
  async remove(id: number, userId: number) {
    try {
      const language = await this.repository.findOne({
        where: {
          id,
          hide: false,
        },
      });

      if (!language) {
        throw new NotFoundException(
          `Language write with ID ${id} not found`,
        );
      }

      language.hide = true;
      language.updator_id = userId;

      await this.repository.save(language);

      return {
        success: true,
        message: 'Language write deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete language write',
        error: error.message,
      });
    }
  }
}