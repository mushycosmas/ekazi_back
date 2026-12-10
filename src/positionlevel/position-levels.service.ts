 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';

import { CreatePositionLevelDto } from './dto/create-position-level.dto';
import { UpdatePositionLevelDto } from './dto/update-position-level.dto';
import { PositionLevels } from 'src/entities/position-levels.entity';

@Injectable()
export class PositionLevelsService {
  constructor(
    @InjectRepository(PositionLevels)
    private readonly repo: Repository<PositionLevels>,
  ) {}

  // CREATE
  async create(dto: CreatePositionLevelDto, userId: number) {
    const positionName = dto.position_name.trim();

    const existing = await this.repo.findOne({
      where: {
        position_name: positionName,
        hide: 0,
      },
    });

    if (existing) {
      throw new ConflictException('Position level already exists');
    }

    try {
      const positionLevel = this.repo.create({
        position_name: positionName,
        creator_id: userId,
        updator_id: userId,
        hide: 0,
        deleted_at: null,
      });

      const saved = await this.repo.save(positionLevel);

      return {
        success: true,
        message: 'Position level created successfully',
        data: saved,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Position level already exists');
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create position level',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll() {
    try {
      const data = await this.repo.find({
        where: {
          hide: 0,
        },
        order: {
          id: 'DESC',
        },
      });

      const formatted = data.map(({ id, position_name }) => ({
        id,
        name: position_name,
      }));

      return {
        success: true,
        message: 'Position levels retrieved successfully',
        data: formatted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to retrieve position levels',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const data = await this.repo.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!data) {
      throw new NotFoundException('Position level not found');
    }

    return {
      success: true,
      message: 'Position level retrieved successfully',
      data,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdatePositionLevelDto,
    userId: number,
  ) {
    const data = await this.repo.findOne({
      where: {
        id,
        hide: 0,
      },
    });

    if (!data) {
      throw new NotFoundException('Position level not found');
    }

    if (dto.position_name !== undefined) {
      const positionName = dto.position_name.trim();

      const existing = await this.repo.findOne({
        where: {
          position_name: positionName,
          hide: 0,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Position level already exists');
      }

      data.position_name = positionName;
    }

    data.updator_id = userId;

    try {
      const updated = await this.repo.save(data);

      return {
        success: true,
        message: 'Position level updated successfully',
        data: updated,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Position level already exists');
      }

      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update position level',
        error: error.message,
      });
    }
  }

 // PERMANENT DELETE
async remove(id: number) {
  const data = await this.repo.findOne({
    where: { id },
  });

  if (!data) {
    throw new NotFoundException('Position level not found');
  }

  try {
    await this.repo.remove(data);

    return {
      success: true,
      message: 'Position level permanently deleted successfully',
    };
  } catch (error) {
    throw new InternalServerErrorException({
      success: false,
      message: 'Failed to permanently delete position level',
      error: error.message,
    });
  }
}
}