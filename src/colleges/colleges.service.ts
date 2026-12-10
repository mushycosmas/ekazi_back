 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Colleges } from 'src/entities/colleges.entity';
import { Repository } from 'typeorm';

import { CreateCollegeDto } from './dto/create-college.dto';
import { UpdateCollegeDto } from './dto/update-college.dto';

@Injectable()
export class CollegesService {
  constructor(
    @InjectRepository(Colleges)
    private readonly collegeRepository: Repository<Colleges>,
  ) {}

  // CREATE
  async create(dto: CreateCollegeDto, userId: number) {
    try {
      const college = this.collegeRepository.create({
        ...dto,
        status: dto.status ?? null,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.collegeRepository.save(college);

      return {
        success: true,
        message: 'College created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create college',
        error: error.message,
      });
    }
  }

  // FIND ALL
async findAll(
  page = 1,
  limit = 20,
  search?: string,
  regionId?: number,
) {
  try {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 20));

    const query = this.collegeRepository
      .createQueryBuilder('college')
      .where('college.hide = :hide', { hide: false })
      .orderBy('college.id', 'DESC');

    const totalQuery = this.collegeRepository
      .createQueryBuilder('college')
      .where('college.hide = :hide', { hide: false });

    if (regionId !== undefined) {
      query.andWhere('college.region_id = :regionId', {
        regionId,
      });

      totalQuery.andWhere('college.region_id = :regionId', {
        regionId,
      });
    }

    if (search?.trim()) {
      const keyword = `%${search.trim()}%`;

      query.andWhere('college.college_name LIKE :search', {
        search: keyword,
      });

      totalQuery.andWhere('college.college_name LIKE :search', {
        search: keyword,
      });
    }

    const [data, total] = await Promise.all([
      query
        .skip((page - 1) * limit)
        .take(limit)
        .getMany(),

      totalQuery.getCount(),
    ]);

    return {
      success: true,
      message: 'Colleges fetched successfully',
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  } catch (error) {
    throw new InternalServerErrorException({
      success: false,
      message: 'Failed to fetch colleges',
      error: error.message,
    });
  }
}

  // FIND ONE
  async findOne(id: number) {
    const college = await this.collegeRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!college) {
      throw new NotFoundException('College not found');
    }

    return {
      success: true,
      message: 'College fetched successfully',
      data: college,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateCollegeDto,
    userId: number,
  ) {
    const college = await this.collegeRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!college) {
      throw new NotFoundException('College not found');
    }

    try {
      Object.assign(college, dto);

      // Explicitly allow status to be set to null.
      if (dto.status !== undefined) {
        college.status = dto.status;
      }

      college.updator_id = userId;

      const updated = await this.collegeRepository.save(college);

      return {
        success: true,
        message: 'College updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update college',
        error: error.message,
      });
    }
  }

// PERMANENT DELETE
async remove(id: number) {
  const college = await this.collegeRepository.findOne({
    where: { id },
  });

  if (!college) {
    throw new NotFoundException('College not found');
  }

  try {
    await this.collegeRepository.remove(college);

    return {
      success: true,
      message: 'College permanently deleted successfully',
    };
  } catch (error) {
    throw new InternalServerErrorException({
      success: false,
      message: 'Failed to permanently delete college',
      error: error.message,
    });
  }
}
}