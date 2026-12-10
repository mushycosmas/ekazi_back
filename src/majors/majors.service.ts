 import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Majors } from 'src/entities/majors.entity';
import { CreateMajorDto } from './dto/create-major.dto';
import { UpdateMajorDto } from './dto/update-major.dto';

@Injectable()
export class MajorsService {
  constructor(
    @InjectRepository(Majors)
    private readonly majorRepository: Repository<Majors>,
  ) {}

  // CREATE
  async create(dto: CreateMajorDto, userId: number) {
    try {
      const name = dto.name.trim();

      const existing = await this.majorRepository
        .createQueryBuilder('major')
        .where('LOWER(major.name) = LOWER(:name)', { name })
        .getOne();

      if (existing) {
        throw new ConflictException('Major already exists');
      }

      const major = this.majorRepository.create({
        name,
        creator_id: userId,
        updator_id: userId,
      });

      const saved = await this.majorRepository.save(major);

      return {
        success: true,
        message: 'Major created successfully',
        data: saved,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create major',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, page);
      limit = Math.max(1, Math.min(limit, 100));

      const query = this.majorRepository
        .createQueryBuilder('major')
        .select([
          'major.id',
          'major.name',
        ])
        .orderBy('major.id', 'DESC');

      if (search) {
        query.where('major.name LIKE :search', {
          search: `%${search}%`,
        });
      }

      const [majors, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        success: true,
        message: 'Majors fetched successfully',
        data: majors.map((major) => ({
          id: major.id,
          name: major.name,
        })),
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch majors',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const major = await this.majorRepository.findOne({
      where: { id },
    });

    if (!major) {
      throw new NotFoundException(
        `Major with ID ${id} not found`,
      );
    }

    return {
      success: true,
      message: 'Major fetched successfully',
      data: major,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateMajorDto,
    userId: number,
  ) {
    try {
      const major = await this.majorRepository.findOne({
        where: { id },
      });

      if (!major) {
        throw new NotFoundException(
          `Major with ID ${id} not found`,
        );
      }

      if (dto.name !== undefined) {
        const name = dto.name.trim();

        const existing = await this.majorRepository
          .createQueryBuilder('major')
          .where('LOWER(major.name) = LOWER(:name)', { name })
          .andWhere('major.id != :id', { id })
          .getOne();

        if (existing) {
          throw new ConflictException('Major already exists');
        }

        major.name = name;
      }

      major.updator_id = userId;

      const updated = await this.majorRepository.save(major);

      return {
        success: true,
        message: 'Major updated successfully',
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
        message: 'Failed to update major',
        error: error.message,
      });
    }
  }

  // DELETE (PERMANENT DELETE)
  async remove(id: number) {
    try {
      const major = await this.majorRepository.findOne({
        where: { id },
      });

      if (!major) {
        throw new NotFoundException(
          `Major with ID ${id} not found`,
        );
      }

      await this.majorRepository.remove(major);

      return {
        success: true,
        message: 'Major deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete major',
        error: error.message,
      });
    }
  }
}