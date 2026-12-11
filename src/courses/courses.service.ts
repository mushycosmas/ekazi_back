import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Courses } from 'src/entities/courses.entity';
import { Repository, Not } from 'typeorm';

import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Courses)
    private readonly courseRepository: Repository<Courses>,
  ) {}

  // CREATE
  async create(dto: CreateCourseDto, userId: number) {
    const courseName = dto.course_name.trim();

    const existing = await this.courseRepository.findOne({
      where: {
        course_name: courseName,
        hide: false,
      },
    });

    if (existing) {
      throw new ConflictException('Course already exists');
    }

    try {
      const course = this.courseRepository.create({
        education_level_id: dto.education_level_id,
        programme_category_id: dto.programme_category_id,
        course_name: courseName,
        creator_id: userId,
        updator_id: userId,
        hide: false,
      });

      const saved = await this.courseRepository.save(course);

      return {
        success: true,
        message: 'Course created successfully',
        data: saved,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create course',
        error: error.message,
      });
    }
  }

  // FIND ALL
async findAll(page = 1, limit = 20, search?: string) {
  try {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 20));

    const query = this.courseRepository
      .createQueryBuilder('course')
      .where('course.hide = :hide', { hide: false })
      .orderBy('course.id', 'DESC');

    const totalQuery = this.courseRepository
      .createQueryBuilder('course')
      .where('course.hide = :hide', { hide: false });

    if (search?.trim()) {
      const keyword = `%${search.trim()}%`;

      query.andWhere('course.course_name LIKE :search', {
        search: keyword,
      });

      totalQuery.andWhere('course.course_name LIKE :search', {
        search: keyword,
      });
    }

    const [courses, total] = await Promise.all([
      query
        .skip((page - 1) * limit)
        .take(limit)
        .getMany(),

      totalQuery.getCount(),
    ]);

    const data = courses.map(({ course_name, ...course }) => ({
      ...course,
      name: course_name,
    }));

    return {
      success: true,
      message: 'Courses fetched successfully',
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  } catch (error) {
    throw new InternalServerErrorException({
      success: false,
      message: 'Failed to fetch courses',
      error: error.message,
    });
  }
}

  // FIND ONE
  async findOne(id: number) {
    const course = await this.courseRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return {
      success: true,
      message: 'Course fetched successfully',
      data: course,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateCourseDto,
    userId: number,
  ) {
    const course = await this.courseRepository.findOne({
      where: {
        id,
        hide: false,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (dto.course_name !== undefined) {
      const courseName = dto.course_name.trim();

      const existing = await this.courseRepository.findOne({
        where: {
          course_name: courseName,
          hide: false,
          id: Not(id),
        },
      });

      if (existing) {
        throw new ConflictException('Course already exists');
      }

      course.course_name = courseName;
    }

    if (dto.education_level_id !== undefined) {
      course.education_level_id = dto.education_level_id;
    }

    if (dto.programme_category_id !== undefined) {
      course.programme_category_id = dto.programme_category_id;
    }

    course.updator_id = userId;

    try {
      const updated = await this.courseRepository.save(course);

      return {
        success: true,
        message: 'Course updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to update course',
        error: error.message,
      });
    }
  }

  // PERMANENT DELETE
  async remove(id: number) {
    const course = await this.courseRepository.findOne({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    try {
      await this.courseRepository.remove(course);

      return {
        success: true,
        message: 'Course permanently deleted successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to permanently delete course',
        error: error.message,
      });
    }
  }
}