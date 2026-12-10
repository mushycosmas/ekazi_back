 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LanguageReads } from 'src/entities/language-reads.entity';
import { CreateLanguageReadDto } from './dto/create-language-read.dto';
import { UpdateLanguageReadDto } from './dto/update-language-read.dto';

@Injectable()
export class LanguagesReadsService {
  constructor(
    @InjectRepository(LanguageReads)
    private readonly languageReadRepository: Repository<LanguageReads>,
  ) {}

  // CREATE
  async create(dto: CreateLanguageReadDto, userId: number) {
    try {
      const readAbility = dto.read_ability.trim();

      const existing = await this.languageReadRepository
        .createQueryBuilder('languageRead')
        .where('LOWER(languageRead.read_ability) = LOWER(:name)', {
          name: readAbility,
        })
        .getOne();

      if (existing) {
        throw new ConflictException(
          'Language read ability already exists',
        );
      }

      const languageRead = this.languageReadRepository.create({
        read_ability: readAbility,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.languageReadRepository.save(languageRead);

      return {
        success: true,
        message: 'Language read ability created successfully',
        data: saved,
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create language read ability',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, page);
      limit = Math.max(1, Math.min(limit, 100));

      const query = this.languageReadRepository
        .createQueryBuilder('languageRead')
        .where('languageRead.hide = :hide', { hide: false })
        .orderBy('languageRead.id', 'DESC');

      if (search) {
        query.andWhere(
          'languageRead.read_ability LIKE :search',
          { search: `%${search}%` },
        );
      }

      const [data, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Language read abilities fetched successfully',
        data: data.map((item) => ({
          id: item.id,
          name: item.read_ability,
        })),
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch language reads',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const languageRead = await this.languageReadRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!languageRead) {
      throw new NotFoundException(
        `Language read ability with ID ${id} not found`,
      );
    }

    return {
      success: true,
      message: 'Language read ability fetched successfully',
      data: languageRead,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateLanguageReadDto,
    userId: number,
  ) {
    try {
      const languageRead = await this.languageReadRepository.findOne({
        where: {
          id,
          hide: false,
        },
      });

      if (!languageRead) {
        throw new NotFoundException(
          `Language read ability with ID ${id} not found`,
        );
      }

      if (dto.read_ability !== undefined) {
        const readAbility = dto.read_ability.trim();

        const existing = await this.languageReadRepository
          .createQueryBuilder('languageRead')
          .where('LOWER(languageRead.read_ability) = LOWER(:name)', {
            name: readAbility,
          })
          .andWhere('languageRead.id != :id', { id })
          .getOne();

        if (existing) {
          throw new ConflictException(
            'Language read ability already exists',
          );
        }

        languageRead.read_ability = readAbility;
      }

      languageRead.updator_id = userId;

      const updated = await this.languageReadRepository.save(languageRead);

      return {
        success: true,
        message: 'Language read ability updated successfully',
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
        message: 'Failed to update language read ability',
        error: error.message,
      });
    }
  }

  // DELETE (PERMANENT DELETE)
  async remove(id: number) {
    try {
      const languageRead = await this.languageReadRepository.findOne({
        where: { id },
      });

      if (!languageRead) {
        throw new NotFoundException(
          `Language read ability with ID ${id} not found`,
        );
      }

      await this.languageReadRepository.remove(languageRead);

      return {
        success: true,
        message: 'Language read ability deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete language read ability',
        error: error.message,
      });
    }
  }
}