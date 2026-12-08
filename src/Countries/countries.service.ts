import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Countries } from 'src/entities/countries.entity';
import { Repository } from 'typeorm';

import { CreateCountryDto } from './dto/create-country.dto';
import { UpdateCountryDto } from './dto/update-country.dto';

@Injectable()
export class CountriesService {

  constructor(
    @InjectRepository(Countries)
    private readonly countryRepository: Repository<Countries>,
  ) { }

  // ==========================================
  // FORMAT COUNTRY NAME
  // ==========================================

  private formatCountryName(name: string): string {
    return name
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  // ==========================================
  // CREATE COUNTRY
  // ==========================================

 async create(
    createCountryDto: CreateCountryDto,
    userId: number,
) {
    const name = this.formatCountryName(
        createCountryDto.name,
    );

    const existingCountry = await this.countryRepository
        .createQueryBuilder('country')
        .where('LOWER(country.name) = LOWER(:name)', { name })
        .getOne();

    if (existingCountry) {
        throw new ConflictException('Country already exists');
    }

    const country = this.countryRepository.create({
        ...createCountryDto,
        name,
        creator_id: userId,
        updator_id: userId,
    });

    const savedCountry = await this.countryRepository.save(country);

    return {
        success: true,
        message: 'Country created successfully',
        data: savedCountry,
    };
}

  // ==========================================
  // FIND ALL WITH PAGINATION AND SEARCH
  // ==========================================

async findAll(page = 1, limit = 20, search?: string) {

    page = Math.max(1, page);
    limit = Math.max(1, Math.min(100, limit));

    try {
        const query = this.countryRepository
            .createQueryBuilder('country')
            .distinct(true)
            .orderBy('country.id', 'DESC');

        if (search) {
            query.where('country.name LIKE :search', {
                search: `%${search}%`,
            });
        }

        const [countries, total] = await query
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            success: true,
            message: 'Countries fetched successfully',
            data: countries,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            total,
        };

    } catch (error) {
        throw new InternalServerErrorException({
            success: false,
            message: 'Failed to fetch countries',
            error: error.message,
        });
    }
}

  // ==========================================
  // FIND ONE
  // ==========================================

  async findOne(id: number) {

    const country = await this.countryRepository.findOne({
      where: { id },
    });

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return {
      success: true,
      message: 'Country retrieved successfully',
      data: country,
    };
  }

  // ==========================================
  // UPDATE COUNTRY
  // ==========================================

  async update(
    id: number,
    updateCountryDto: UpdateCountryDto,
  ) {

    const country = await this.countryRepository.findOne({
      where: { id },
    });

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    if (updateCountryDto.name) {

      const name = this.formatCountryName(
        updateCountryDto.name,
      );

      const duplicate = await this.countryRepository
        .createQueryBuilder('country')
        .where('LOWER(country.name) = LOWER(:name)', { name })
        .andWhere('country.id != :id', { id })
        .getOne();

      if (duplicate) {
        throw new ConflictException('Country already exists');
      }

      country.name = name;
    }

    Object.assign(country, {
      citizenship: updateCountryDto.citizenship ?? country.citizenship,
      country_code: updateCountryDto.country_code ?? country.country_code,
      alpha_code: updateCountryDto.alpha_code ?? country.alpha_code,
      currency: updateCountryDto.currency ?? country.currency,
    });

    const updatedCountry = await this.countryRepository.save(country);

    return {
      success: true,
      message: 'Country updated successfully',
      data: updatedCountry,
    };
  }

  // ==========================================
  // DELETE COUNTRY
  // ==========================================

  async remove(id: number) {

    const country = await this.countryRepository.findOne({
      where: { id },
    });

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    await this.countryRepository.remove(country);

    return {
      success: true,
      message: 'Country deleted successfully',
    };
  }
}