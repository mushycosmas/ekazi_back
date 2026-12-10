 import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Genders } from 'src/entities/genders.entity';
import { Repository, Not } from 'typeorm';

import { CreateGenderDto } from './dto/create-gender.dto';
import { UpdateGenderDto } from './dto/update-gender.dto';

@Injectable()
export class GendersService {
  constructor(
    @InjectRepository(Genders)
    private readonly genderRepository: Repository<Genders>,
  ) {}

  // CREATE
  async create(dto: CreateGenderDto, userId: number) {
    const genderName = dto.gender_name.trim();

    const existing = await this.genderRepository.findOne({
      where: {
        gender_name: genderName,
        hide: false,
      },
    });

    if (existing) {
      throw new ConflictException('Gender already exists');
    }

    try {
      const gender = this.genderRepository.create({
        gender_name: genderName,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.genderRepository.save(gender);

      return {
        success: true,
        message: 'Gender created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create gender',
        error: error.message,
      });
    }
  }

  // FIND ALL
  async findAll() {
    try {
      const genders = await this.genderRepository.find({
        where: {
          hide: false,
        },
        order: {
          id: 'DESC',
        },
      });

      const data = genders.map((gender) => ({
        id: gender.id,
        name: gender.gender_name,
      }));

      return {
        success: true,
        message: 'Genders fetched successfully',
        data,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch genders',
        error: error.message,
      });
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const gender = await this.genderRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!gender) {
      throw new NotFoundException('Gender not found');
    }

    return {
      success: true,
      message: 'Gender fetched successfully',
      data: gender,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateGenderDto,
    userId: number,
  ) {
    const gender = await this.genderRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!gender) {
      throw new NotFoundException('Gender not found');
    }

    if (dto.gender_name !== undefined) {
      const genderName = dto.gender_name.trim();

      const existing = await this.genderRepository.findOne({
        where: {
          gender_name: genderName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Gender already exists');
      }

      gender.gender_name = genderName;
    }

    gender.updator_id = userId;

    try {
      const updated = await this.genderRepository.save(gender);

      return {
        success: true,
        message: 'Gender updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update gender',
        error: error.message,
      });
    }
  }

  // SOFT DELETE
  async remove(id: number, userId: number) {
    const gender = await this.genderRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!gender) {
      throw new NotFoundException('Gender not found');
    }

    try {
      gender.hide = true;
      gender.updator_id = userId;

      const deleted = await this.genderRepository.save(gender);

      return {
        success: true,
        message: 'Gender deleted successfully',
        data: deleted,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to delete gender',
        error: error.message,
      });
    }
  }
}