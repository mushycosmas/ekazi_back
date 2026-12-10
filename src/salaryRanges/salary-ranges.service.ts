 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SalaryRanges } from 'src/entities/salary-ranges.entity';
import { CreateSalaryRangeDto } from './dto/create-salary-range.dto';
import { UpdateSalaryRangeDto } from './dto/update-salary-range.dto';

@Injectable()
export class SalaryRangesService {
  constructor(
    @InjectRepository(SalaryRanges)
    private readonly salaryRepository: Repository<SalaryRanges>,
  ) {}

  // CREATE
  async create(dto: CreateSalaryRangeDto) {
    try {
      const existing = await this.salaryRepository.findOne({
        where: {
          low: dto.low,
          high: dto.high,
        },
      });

      if (existing) {
        throw new ConflictException('Salary range already exists');
      }

      const salary = this.salaryRepository.create({
        low: dto.low,
        high: dto.high,
      });

      const saved = await this.salaryRepository.save(salary);

      return {
        success: true,
        message: 'Salary range created successfully',
        data: {
          id: saved.id,
          range: `${saved.low} - ${saved.high}`,
          low: saved.low,
          high: saved.high,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create salary range',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.salaryRepository
        .createQueryBuilder('salary')
        .orderBy('salary.id', 'DESC');

      if (search?.trim()) {
        query.andWhere(
          '(CAST(salary.low AS CHAR) LIKE :search OR CAST(salary.high AS CHAR) LIKE :search)',
          { search: `%${search.trim()}%` },
        );
      }

      const [salaries, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const data = salaries.map((item) => ({
        id: item.id,
        range: `${item.low} - ${item.high}`,
        low: item.low,
        high: item.high,
      }));

      return {
        success: true,
        message: 'Salary ranges fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch salary ranges',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const salary = await this.salaryRepository.findOne({
      where: { id },
    });

    if (!salary) {
      throw new NotFoundException('Salary range not found');
    }

    return {
      success: true,
      message: 'Salary range fetched successfully',
      data: {
        id: salary.id,
        range: `${salary.low} - ${salary.high}`,
        low: salary.low,
        high: salary.high,
      },
    };
  }

  // UPDATE
  async update(id: number, dto: UpdateSalaryRangeDto) {
    const salary = await this.salaryRepository.findOne({
      where: { id },
    });

    if (!salary) {
      throw new NotFoundException('Salary range not found');
    }

    const low = dto.low ?? salary.low;
    const high = dto.high ?? salary.high;

    if (high <= low) {
      throw new ConflictException(
        'High salary must be greater than low salary',
      );
    }

    const existing = await this.salaryRepository.findOne({
      where: {
        low,
        high,
      },
    });

    if (existing && existing.id !== id) {
      throw new ConflictException('Salary range already exists');
    }

    try {
      salary.low = low;
      salary.high = high;

      const updated = await this.salaryRepository.save(salary);

      return {
        success: true,
        message: 'Salary range updated successfully',
        data: {
          id: updated.id,
          range: `${updated.low} - ${updated.high}`,
          low: updated.low,
          high: updated.high,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update salary range',
        error: error.message,
      });
    }
  }

  // PERMANENT DELETE
  async remove(id: number) {
    const salary = await this.salaryRepository.findOne({
      where: { id },
    });

    if (!salary) {
      throw new NotFoundException('Salary range not found');
    }

    try {
      await this.salaryRepository.remove(salary);

      return {
        success: true,
        message: 'Salary range permanently deleted successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete salary range',
        error: error.message,
      });
    }
  }
}