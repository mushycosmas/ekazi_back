 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Softwares } from 'src/entities/softwares.entity';
import { Repository, Not } from 'typeorm';

import { CreateSoftwareDto } from './dto/create-software.dto';
import { UpdateSoftwareDto } from './dto/update-software.dto';

@Injectable()
export class SoftwaresService {
  constructor(
    @InjectRepository(Softwares)
    private readonly softwareRepository: Repository<Softwares>,
  ) {}

  // CREATE
  async create(dto: CreateSoftwareDto, userId: number) {
    const softwareName = dto.software_name.trim();

    const existing = await this.softwareRepository.findOne({
      where: {
        software_name: softwareName,
        hide: false,
      },
    });

    if (existing) {
      throw new ConflictException('Software already exists');
    }

    try {
      const software = this.softwareRepository.create({
        software_name: softwareName,
        creator_id: userId,
        updator_id: userId,
        hide: false,
        deleted_at: null,
      });

      const saved = await this.softwareRepository.save(software);

      return {
        success: true,
        message: 'Software created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create software',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll(page = 1, limit = 20, search?: string) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 20));

      const query = this.softwareRepository
        .createQueryBuilder('software')
        .select([
          'MIN(software.id) AS id',
          'software.software_name AS software_name',
        ])
        .where('software.hide = :hide', { hide: false })
        .andWhere('software.software_name IS NOT NULL')
        .groupBy('software.software_name')
        .orderBy('id', 'DESC');

      const totalQuery = this.softwareRepository
        .createQueryBuilder('software')
        .where('software.hide = :hide', { hide: false })
        .andWhere('software.software_name IS NOT NULL');

      if (search?.trim()) {
        const keyword = `%${search.trim()}%`;

        query.andWhere('software.software_name LIKE :search', {
          search: keyword,
        });

        totalQuery.andWhere('software.software_name LIKE :search', {
          search: keyword,
        });
      }

      const totalResult = await totalQuery
        .select('COUNT(DISTINCT software.software_name)', 'count')
        .getRawOne();

      const total = Number(totalResult?.count || 0);

      const data = await query
        .offset((page - 1) * limit)
        .limit(limit)
        .getRawMany();

      return {
        success: true,
        message: 'Softwares fetched successfully',
        data,
        current_page: page,
        per_page: limit,
        total_pages: Math.ceil(total / limit),
        total,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch softwares',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const software = await this.softwareRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!software) {
      throw new NotFoundException('Software not found');
    }

    return {
      success: true,
      message: 'Software fetched successfully',
      data: software,
    };
  }

  // UPDATE
  async update(id: number, dto: UpdateSoftwareDto, userId: number) {
    const software = await this.softwareRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!software) {
      throw new NotFoundException('Software not found');
    }

    if (dto.software_name !== undefined) {
      const softwareName = dto.software_name.trim();

      const existing = await this.softwareRepository.findOne({
        where: {
          software_name: softwareName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Software already exists');
      }

      software.software_name = softwareName;
    }

    software.updator_id = userId;

    try {
      const updated = await this.softwareRepository.save(software);

      return {
        success: true,
        message: 'Software updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update software',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId: number) {
    const software = await this.softwareRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!software) {
      throw new NotFoundException('Software not found');
    }

    try {
      software.hide = true;
      software.deleted_at = new Date();
      software.updator_id = userId;

      const deleted = await this.softwareRepository.save(software);

      return {
        success: true,
        message: 'Software deleted successfully',
        data: deleted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete software',
        error: error.message,
      });
    }
  }
}