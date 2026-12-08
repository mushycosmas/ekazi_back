 import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Industries } from 'src/entities/industries.entity';
import { Repository } from 'typeorm';

import { CreateIndustryDto } from './dto/create-industry.dto';
import { UpdateIndustryDto } from './dto/update-industry.dto';

@Injectable()
export class IndustriesService {

    constructor(
        @InjectRepository(Industries)
        private readonly industryRepository: Repository<Industries>,
    ) {}

    // ==========================================
    // FORMAT INDUSTRY NAME
    // ==========================================

    private formatIndustryName(name: string): string {
        return name
            .trim()
            .toLowerCase()
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    // ==========================================
    // CREATE INDUSTRY
    // ==========================================

async create(createIndustryDto: CreateIndustryDto, userId: number) {

    const industry_name = this.formatIndustryName(
        createIndustryDto.industry_name,
    );

    const slug = this.generateSlug(industry_name);

    const existingIndustry = await this.industryRepository
        .createQueryBuilder('industry')
        .where('LOWER(industry.industry_name) = LOWER(:name)', {
            name: industry_name,
        })
        .getOne();

    if (existingIndustry) {
        throw new ConflictException('Industry already exists');
    }

    const now = new Date();

    const industry = this.industryRepository.create({
        industry_name,
        slug,
        creator_id: userId,
        updator_id: userId,
        created_at: now,
        updated_at: now,
    });

    const savedIndustry = await this.industryRepository.save(industry);

    return {
        success: true,
        message: 'Industry created successfully',
        data: savedIndustry,
    };
}

    // ==========================================
    // FIND ALL WITH PAGINATION AND SEARCH
    // ==========================================

    async findAll(page = 1, limit = 20, search?: string) {

        page = Math.max(1, page);
        limit = Math.max(1, Math.min(100, limit));

        try {
            const query = this.industryRepository
                .createQueryBuilder('industry')
                .orderBy('industry.id', 'DESC');

            if (search) {
                query.where(
                    'industry.industry_name LIKE :search',
                    { search: `%${search}%` },
                );
            }

            const [industries, total] = await query
                .skip((page - 1) * limit)
                .take(limit)
                .getManyAndCount();

            const data = industries.map((industry) => ({
                id: industry.id,
                name: industry.industry_name,
            }));

            return {
                success: true,
                message: 'Industries fetched successfully',
                data,
                current_page: page,
                per_page: limit,
                total_pages: Math.ceil(total / limit),
                total,
            };

        } catch (error) {
            throw new InternalServerErrorException({
                success: false,
                message: 'Failed to fetch industries',
                error: error.message,
            });
        }
    }

    // ==========================================
    // FIND ONE
    // ==========================================

    async findOne(id: number) {

        const industry = await this.industryRepository.findOne({
            where: { id },
        });

        if (!industry) {
            throw new NotFoundException('Industry not found');
        }

        return {
            success: true,
            message: 'Industry retrieved successfully',
            data: {
                id: industry.id,
                name: industry.industry_name,
            },
        };
    }

    // ==========================================
    // UPDATE INDUSTRY
    // ==========================================

    async update(
        id: number,
        updateIndustryDto: UpdateIndustryDto,
    ) {

        const industry = await this.industryRepository.findOne({
            where: { id },
        });

        if (!industry) {
            throw new NotFoundException('Industry not found');
        }

        if (updateIndustryDto.industry_name) {

            const industry_name = this.formatIndustryName(
                updateIndustryDto.industry_name,
            );

            const duplicate = await this.industryRepository
                .createQueryBuilder('industry')
                .where(
                    'LOWER(industry.industry_name) = LOWER(:name)',
                    { name: industry_name },
                )
                .andWhere('industry.id != :id', { id })
                .getOne();

            if (duplicate) {
                throw new ConflictException('Industry already exists');
            }

            industry.industry_name = industry_name;
        }

        const updatedIndustry = await this.industryRepository.save(industry);

        return {
            success: true,
            message: 'Industry updated successfully',
            data: updatedIndustry,
        };
    }

    // ==========================================
    // DELETE INDUSTRY
    // ==========================================

    async remove(id: number) {

        const industry = await this.industryRepository.findOne({
            where: { id },
        });

        if (!industry) {
            throw new NotFoundException('Industry not found');
        }

        await this.industryRepository.remove(industry);

        return {
            success: true,
            message: 'Industry deleted successfully',
        };
    }
 

private generateSlug(name: string): string {
    return name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}
}