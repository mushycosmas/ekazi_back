 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LanguageSpeaks } from 'src/entities/language-speaks.entity';
import { CreateLanguageSpeakDto } from './dto/create-language-speak.dto';
import { UpdateLanguageSpeakDto } from './dto/update-language-speak.dto';

@Injectable()
export class LanguageSpeaksService {
  constructor(
    @InjectRepository(LanguageSpeaks)
    private readonly languageSpeakRepository: Repository<LanguageSpeaks>,
  ) {}

  // CREATE
  async create(dto: CreateLanguageSpeakDto, userId: number) {
    try {
      const speakAbility = dto.speak_ability.trim();

      const existing = await this.languageSpeakRepository
        .createQueryBuilder('speak')
        .where('LOWER(speak.speak_ability) = LOWER(:name)', {
          name: speakAbility,
        })
        .getOne();

      if (existing) {
        throw new ConflictException('Language speak ability already exists');
      }

      const languageSpeak = this.languageSpeakRepository.create({
        speak_ability: speakAbility,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.languageSpeakRepository.save(languageSpeak);

      return {
        success: true,
        message: 'Language speak ability created successfully',
        data: saved,
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create language speak ability',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, page);
      limit = Math.max(1, Math.min(limit, 100));

      const query = this.languageSpeakRepository
        .createQueryBuilder('speak')
        .where('speak.hide = :hide', { hide: false })
        .orderBy('speak.id', 'DESC');

      if (search) {
        query.andWhere(
          'speak.speak_ability LIKE :search',
          { search: `%${search}%` },
        );
      }

      const [data, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Language speak abilities fetched successfully',
        data: data.map((item) => ({
          id: item.id,
          name: item.speak_ability,
        })),
        current_page: page,
        per_page: limit,
        total,
        total_pages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch language speaks',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const languageSpeak = await this.languageSpeakRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!languageSpeak) {
      throw new NotFoundException(
        `Language speak ability with ID ${id} not found`,
      );
    }

    return {
      success: true,
      data: languageSpeak,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateLanguageSpeakDto,
    userId: number,
  ) {
    try {
      const languageSpeak = await this.languageSpeakRepository.findOne({
        where: { id, hide: false },
      });

      if (!languageSpeak) {
        throw new NotFoundException(
          `Language speak ability with ID ${id} not found`,
        );
      }

      if (dto.speak_ability !== undefined) {
        const speakAbility = dto.speak_ability.trim();

        const existing = await this.languageSpeakRepository
          .createQueryBuilder('speak')
          .where('LOWER(speak.speak_ability) = LOWER(:name)', {
            name: speakAbility,
          })
          .andWhere('speak.id != :id', { id })
          .getOne();

        if (existing) {
          throw new ConflictException(
            'Language speak ability already exists',
          );
        }

        languageSpeak.speak_ability = speakAbility;
      }

      languageSpeak.updator_id = userId;

      const updated = await this.languageSpeakRepository.save(languageSpeak);

      return {
        success: true,
        message: 'Language speak ability updated successfully',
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
        message: 'Failed to update language speak ability',
        error: error.message,
      });
    }
  }

  // DELETE (PERMANENT DELETE)
  async remove(id: number) {
    try {
      const languageSpeak = await this.languageSpeakRepository.findOne({
        where: { id },
      });

      if (!languageSpeak) {
        throw new NotFoundException(
          `Language speak ability with ID ${id} not found`,
        );
      }

      await this.languageSpeakRepository.remove(languageSpeak);

      return {
        success: true,
        message: 'Language speak ability deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete language speak ability',
        error: error.message,
      });
    }
  }
}