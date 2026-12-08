 
import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { EducationLevels } from 'src/entities/education-levels.entity';

import { CreateEducationLevelDto } from './dto/create-education-level.dto';
import { UpdateEducationLevelDto } from './dto/update-education-level.dto';

@Injectable()
export class EducationLevelsService {

    constructor(
        @InjectRepository(EducationLevels)
        private readonly educationRepository: Repository<EducationLevels>,
    ) {}

    // ==========================================
    // FORMAT EDUCATION LEVEL
    // ==========================================

    private formatEducationLevel(name: string): string {
        return name
            .trim()
            .toLowerCase()
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    // ==========================================
    // CREATE
    // ==========================================

    async create(
        dto: CreateEducationLevelDto,
        userId: number,
    ) {

        const education_level = this.formatEducationLevel(
            dto.education_level,
        );

        const existing = await this.educationRepository.findOne({
            where: {
                education_level,
                hide: false,
            },
        });

        if (existing) {
            throw new ConflictException(
                'Education level already exists',
            );
        }

        const now = new Date();

        const education = this.educationRepository.create({
            education_level,
            creator_id: userId,
            updator_id: userId,
            hide: false,
            created_at: now,
            updated_at: now,
        });

        const saved = await this.educationRepository.save(education);

        return {
            success: true,
            message: 'Education level created successfully',
            data: saved,
        };
    }

    // ==========================================
    // FIND ALL
    // ==========================================

    async findAll(
        page = 1,
        limit = 20,
        search?: string,
    ) {

        page = Math.max(1, page);
        limit = Math.max(1, Math.min(100, limit));

        try {

            const query = this.educationRepository
                .createQueryBuilder('education')
                .where('education.hide = :hide', { hide: 0 })
                .orderBy('education.id', 'DESC');

            if (search) {
                query.andWhere(
                    'education.education_level LIKE :search',
                    { search: `%${search}%` },
                );
            }

            const [records, total] = await query
                .skip((page - 1) * limit)
                .take(limit)
                .getManyAndCount();

            const data = records.map(item => ({
                id: item.id,
                education_level: item.education_level,
            }));

            return {
                success: true,
                message: 'Education levels fetched successfully',
                data,
                current_page: page,
                per_page: limit,
                total_pages: Math.ceil(total / limit),
                total,
            };

        } catch (error) {
            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to fetch education levels',
                error: error.message,
            });
        }
    }

    // ==========================================
    // FIND ONE
    // ==========================================

    async findOne(id: number) {

        const education = await this.educationRepository.findOne({
            where: {
                id,
                hide: false,
            },
        });

        if (!education) {
            throw new NotFoundException(
                'Education level not found',
            );
        }

        return {
            success: true,
            message: 'Education level retrieved successfully',
            data: education,
        };
    }

    // ==========================================
    // UPDATE
    // ==========================================

    async update(
        id: number,
        dto: UpdateEducationLevelDto,
        userId: number,
    ) {

        const education = await this.educationRepository.findOne({
            where: {
                id,
                hide: false,
            },
        });

        if (!education) {
            throw new NotFoundException(
                'Education level not found',
            );
        }

        if (dto.education_level !== undefined) {

            const name = this.formatEducationLevel(
                dto.education_level,
            );

            const duplicate = await this.educationRepository
                .createQueryBuilder('education')
                .where(
                    'LOWER(education.education_level) = LOWER(:name)',
                    { name },
                )
                .andWhere('education.hide = :hide', { hide: 0 })
                .andWhere('education.id != :id', { id })
                .getOne();

            if (duplicate) {
                throw new ConflictException(
                    'Education level already exists',
                );
            }

            education.education_level = name;
        }

  

        const updated = await this.educationRepository.save(education);

        return {
            success: true,
            message: 'Education level updated successfully',
            data: updated,
        };
    }

    // ==========================================
    // SOFT DELETE
    // ==========================================

    async remove(id: number, userId: number) {

        const education = await this.educationRepository.findOne({
            where: {
                id,
                hide: false,
            },
        });

        if (!education) {
            throw new NotFoundException(
                'Education level not found',
            );
        }

        education.hide = true;
       
        education.updated_at = new Date();

        await this.educationRepository.save(education);

        return {
            success: true,
            message: 'Education level deleted successfully',
        };
    }
}
