import {
    Injectable,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Regions } from 'src/entities/regions.entity';
import { Countries } from 'src/entities/countries.entity';
import { Repository } from 'typeorm';

import { CreateRegionDto } from './dto/create-region.dto';
import { UpdateRegionDto } from './dto/update-region.dto';

@Injectable()
export class RegionsService {

    constructor(
        @InjectRepository(Regions)
        private readonly regionRepository: Repository<Regions>,

        @InjectRepository(Countries)
        private readonly countryRepository: Repository<Countries>,
    ) { }

    // =====================================================
    // CREATE REGION
    // =====================================================

  async create(createRegionDto: CreateRegionDto) {

    const { country_id } = createRegionDto;

    const regionName = this.formatRegionName(
        createRegionDto.region_name,
    );

    const slug = this.generateSlug(regionName);

    const country = await this.countryRepository.findOne({
        where: { id: country_id },
    });

    if (!country) {
        throw new NotFoundException('Country not found');
    }

    const existingRegion = await this.regionRepository.findOne({
        where: {
            region_name: regionName,
            country: { id: country_id },
        },
    });

    if (existingRegion) {
        throw new ConflictException(
            'Region already exists in this country',
        );
    }

    const region = this.regionRepository.create({
        region_name: regionName,
        slug,
        country,
    });

    const savedRegion = await this.regionRepository.save(region);

    return {
        success: true,
        message: 'Region created successfully',
        data: savedRegion,
    };
}

    // =====================================================
    // FIND ALL WITH PAGINATION AND SEARCH
    // =====================================================

    async findAll(
    page = 1,
    limit = 20,
    search?: string,
    countryId?: number,
) {
    page = Math.max(1, page);
    limit = Math.max(1, Math.min(100, limit));

    const query = this.regionRepository
        .createQueryBuilder('region')
        .leftJoinAndSelect('region.country', 'country')
        .select([
            'region.id',
            'region.region_name',
            'region.slug',
            'country.id',
            'country.name',
        ])
        .orderBy('region.id', 'DESC');

    // Search by region name
    if (search) {
        query.andWhere('region.region_name LIKE :search', {
            search: `%${search}%`,
        });
    }

    // Filter by country ID
    if (countryId) {
        query.andWhere('country.id = :countryId', {
            countryId,
        });
    }

    const [regions, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

    const data = regions.map((region) => ({
        id: region.id,
        name: region.region_name,
        slug: region.slug ?? null,
        country: region.country
            ? {
                id: region.country.id,
                name: region.country.name,
            }
            : null,
    }));

    return {
        success: true,
        message: 'Regions fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
    };
}
    // =====================================================
    // FIND ONE REGION
    // =====================================================

    async findOne(id: number) {

        const region = await this.regionRepository
            .createQueryBuilder('region')
            .leftJoinAndSelect('region.country', 'country')
            .select([
                'region.id',
                'region.region_name',
                'region.slug',
                'country.id',
                'country.name',
            ])
            .where('region.id = :id', { id })
            .getOne();

        if (!region) {
            throw new NotFoundException('Region not found');
        }

        return {
            success: true,
            message: 'Region retrieved successfully',
            data: {
                id: region.id,
                name: region.region_name,
                slug: region.slug ?? null,
                country: region.country
                    ? {
                        id: region.country.id,
                        name: region.country.name,
                    }
                    : null,
            },
        };
    }

    // =====================================================
    // UPDATE REGION
    // =====================================================

    async update(id: number, updateRegionDto: UpdateRegionDto) {

        const region = await this.regionRepository.findOne({
            where: { id },
        });

        if (!region) {
            throw new NotFoundException('Region not found');
        }

        if (updateRegionDto.country_id) {
            const country = await this.countryRepository.findOne({
                where: { id: updateRegionDto.country_id },
            });

            if (!country) {
                throw new NotFoundException('Country not found');
            }

            region.country = country;
        }

        if (updateRegionDto.region_name) {
            const duplicate = await this.regionRepository
                .createQueryBuilder('region')
                .where('LOWER(region.region_name) = LOWER(:name)', {
                    name: updateRegionDto.region_name,
                })
                .andWhere('region.id != :id', { id })
                .andWhere('region.country_id = :countryId', {
                    countryId: updateRegionDto.country_id ?? region.country?.id,
                })
                .getOne();

            if (duplicate) {
                throw new ConflictException('Region already exists');
            }
        }

        Object.assign(region, {
            region_name: updateRegionDto.region_name ?? region.region_name,
            slug: updateRegionDto.slug ?? region.slug,
        });

        const updatedRegion = await this.regionRepository.save(region);

        return {
            success: true,
            message: 'Region updated successfully',
            data: updatedRegion,
        };
    }

    // =====================================================
    // DELETE REGION
    // =====================================================

    async remove(id: number) {

        const region = await this.regionRepository.findOne({
            where: { id },
        });

        if (!region) {
            throw new NotFoundException('Region not found');
        }

        await this.regionRepository.remove(region);

        return {
            success: true,
            message: 'Region deleted successfully',
        };
    }
    private formatRegionName(name: string): string {
        return name
            .trim()
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    }

    private generateSlug(name: string): string {
        return name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }
}