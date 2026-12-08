import {
    Injectable,
    InternalServerErrorException,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Languages } from 'src/entities/languages.entity';
import { Repository } from 'typeorm';
import { CreateLanguageDto } from './dto/create-language.dto';
import { UpdateLanguageDto } from './dto/update-language.dto';

@Injectable()
export class LanguagesService {
    constructor(
        @InjectRepository(Languages)
        private readonly languageRepository: Repository<Languages>,
    ) { }

    // CREATE
    async create(dto: CreateLanguageDto, userId: number) {
        try {
            const languageName = dto.language_name.trim();

            const existing = await this.languageRepository
                .createQueryBuilder('language')
                .where('LOWER(language.language_name) = LOWER(:name)', {
                    name: languageName,
                })
                .andWhere('language.hide = :hide', { hide: false })
                .getOne();

            if (existing) {
                throw new ConflictException('Language already exists');
            }

            const language = this.languageRepository.create({
                language_name: languageName,
                creator_id: userId,
                updator_id: userId,
                hide: false,
            });

            const savedLanguage = await this.languageRepository.save(language);

            return {
                success: true,
                message: 'Language created successfully',
                data: savedLanguage,
            };
        } catch (error) {
            if (error instanceof ConflictException) {
                throw error;
            }

            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to create language',
                error: error.message,
            });
        }
    }

    // FIND ALL
    async findAll(page = 1, limit = 20, search?: string) {
        try {
            page = Math.max(1, page);
            limit = Math.max(1, Math.min(limit, 100));

            const query = this.languageRepository
                .createQueryBuilder('language')
                .select([
                    'MIN(language.id) as id',
                    'language.language_name as language_name',
                ])
                .groupBy('language.language_name')
                .orderBy('id', 'DESC');

            if (search) {
                query.andWhere(
                    'language.language_name LIKE :search',
                    { search: `%${search}%` },
                );
            }

            const totalQuery = this.languageRepository
                .createQueryBuilder('language');

            if (search) {
                totalQuery.where(
                    'language.language_name LIKE :search',
                    { search: `%${search}%` },
                );
            }

            const totalResult = await totalQuery
                .select(
                    'COUNT(DISTINCT language.language_name)',
                    'count',
                )
                .getRawOne();

            const total = Number(totalResult.count);

            const data = await query
                .offset((page - 1) * limit)
                .limit(limit)
                .getRawMany();

            return {
                success: true,
                message: 'Languages fetched successfully',
                data,
                current_page: page,
                per_page: limit,
                total_pages: Math.ceil(total / limit),
                total,
            };
        } catch (error) {
            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to fetch languages',
                error: error.message,
            });
        }
    }

    // FIND ONE
    async findOne(id: number) {
        const language = await this.languageRepository.findOne({
            where: { id },
        });

        if (!language) {
            throw new NotFoundException('Language not found');
        }

        return {
            success: true,
            data: language,
        };
    }
    // UPDATE LANGUAGE
    async update(id: number, dto: UpdateLanguageDto, userId: number) {
        try {
            const language = await this.languageRepository.findOne({
                where: { id },
            });

            if (!language) {
                throw new NotFoundException({
                    success: false,
                    message: `Language with ID ${id} not found`,
                });
            }

            if (dto.language_name) {
                const languageName = dto.language_name.trim();

                const existing = await this.languageRepository
                    .createQueryBuilder('language')
                    .where('LOWER(language.language_name) = LOWER(:name)', {
                        name: languageName,
                    })
                    .andWhere('language.id != :id', { id })
                    .getOne();

                if (existing) {
                    throw new ConflictException('Language already exists');
                }

                language.language_name = languageName;
            }

            language.updator_id = userId;

            const updatedLanguage =
                await this.languageRepository.save(language);

            return {
                success: true,
                message: 'Language updated successfully',
                data: updatedLanguage,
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
                message: 'Failed to update language',
                error: error.message,
            });
        }
    }
    // DELETE (PERMANENT DELETE)
    async remove(id: number) {
        try {
            const language = await this.languageRepository.findOne({
                where: { id },
            });

            if (!language) {
                throw new NotFoundException('Language not found');
            }

            await this.languageRepository.remove(language);

            return {
                success: true,
                message: 'Language permanently deleted successfully',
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
                message: 'Failed to delete language',
                error: error.message,
            });
        }
    }
}