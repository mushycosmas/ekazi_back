 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LanguageUnderstands } from 'src/entities/language-understands.entity';

import { CreateLanguageUnderstandDto } from './dto/create-language-understand.dto';
import { UpdateLanguageUnderstandDto } from './dto/update-language-understand.dto';

@Injectable()
export class LanguageUnderstandsService {
  constructor(
    @InjectRepository(LanguageUnderstands)
    private readonly repository: Repository<LanguageUnderstands>,
  ) {}

  // CREATE
  async create(dto: CreateLanguageUnderstandDto, userId: number) {
    try {
      const name = dto.understand_ability.trim();

      const existing = await this.repository
        .createQueryBuilder('language')
        .where(
          'LOWER(language.understand_ability) = LOWER(:name)',
          { name },
        )
        .andWhere('language.hide = :hide', { hide: false })
        .getOne();

      if (existing) {
        throw new ConflictException(
          'Language understand ability already exists',
        );
      }

      const language = this.repository.create({
        understand_ability: name,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.repository.save(language);

      return {
        success: true,
        message: 'Language understand created successfully',
        data: {
          id: saved.id,
          name: saved.understand_ability,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create language understand',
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
          'language.understand_ability LIKE :search',
          { search: `%${search}%` },
        );
      }

      const [languages, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Language understands fetched successfully',
        data: languages.map((item) => ({
          id: item.id,
          name: item.understand_ability,
        })),
        current_page: page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch language understands',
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
        `Language understand with ID ${id} not found`,
      );
    }

    return {
      success: true,
      message: 'Language understand fetched successfully',
      data: {
        id: language.id,
        name: language.understand_ability,
      },
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateLanguageUnderstandDto,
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
          `Language understand with ID ${id} not found`,
        );
      }

      if (dto.understand_ability !== undefined) {
        const name = dto.understand_ability.trim();

        const existing = await this.repository
          .createQueryBuilder('language')
          .where(
            'LOWER(language.understand_ability) = LOWER(:name)',
            { name },
          )
          .andWhere('language.id != :id', { id })
          .andWhere('language.hide = :hide', { hide: false })
          .getOne();

        if (existing) {
          throw new ConflictException(
            'Language understand ability already exists',
          );
        }

        language.understand_ability = name;
      }

      language.updator_id = userId;

      const updated = await this.repository.save(language);

      return {
        success: true,
        message: 'Language understand updated successfully',
        data: {
          id: updated.id,
          name: updated.understand_ability,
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
        message: 'Failed to update language understand',
        error: error.message,
      });
    }
  }

  // DELETE (PERMANENT DELETE)
  async remove(id: number) {
    try {
      const language = await this.repository.findOne({
        where: { id },
      });

      if (!language) {
        throw new NotFoundException(
          `Language understand with ID ${id} not found`,
        );
      }

      await this.repository.remove(language);

      return {
        success: true,
        message: 'Language understand deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete language understand',
        error: error.message,
      });
    }
  }
}