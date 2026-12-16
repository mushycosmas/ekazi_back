 
import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { NonUserApplication } from 'src/entities/applicants/non-user-application.entity';
import { NonUserApplicationFile } from 'src/entities/applicants/non-user-application-file.entity';
import { CreateNonUserApplicationDto } from './dto/create-non-user-application.dto';
import { UpdateNonUserApplicationDto } from './dto/update-non-user-application.dto';
import { AddNonUserApplicationFilesDto } from './dto/add-non-user-application-files.dto';

 

@Injectable()
export class NonUserApplicationsService {
  constructor(
    @InjectRepository(NonUserApplication)
    private readonly applicationRepository: Repository<NonUserApplication>,

    @InjectRepository(NonUserApplicationFile)
    private readonly fileRepository: Repository<NonUserApplicationFile>,
  ) {}

  // CREATE
  async create(dto: CreateNonUserApplicationDto) {
    try {
      const { files, ...applicationData } = dto;

      const application = this.applicationRepository.create(
        applicationData,
      );

      const savedApplication =
        await this.applicationRepository.save(application);

      if (files && files.length > 0) {
        const applicationFiles = files.map((file) =>
          this.fileRepository.create({
            non_user_application_id: savedApplication.id,
            file_path: file.file_path,
            original_name: file.original_name,
          }),
        );

        await this.fileRepository.save(applicationFiles);
      }

      return this.findOne(savedApplication.id);
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to create application',
        error: error.message,
      });
    }
  }

  // GET ALL WITH PAGINATION
  async findAll(
    page = 1,
    limit = 10,
    job_id?: number,
    applicant_email?: string,
  ) {
    try {
      page = Math.max(1, Number(page) || 1);
      limit = Math.min(100, Math.max(1, Number(limit) || 10));

      const query = this.applicationRepository
        .createQueryBuilder('application')
        .leftJoinAndSelect('application.job', 'job')
        .leftJoinAndSelect('application.files', 'files')
        .orderBy('application.created_at', 'DESC');

      if (job_id) {
        query.andWhere('application.job_id = :job_id', {
          job_id,
        });
      }

      if (applicant_email) {
        query.andWhere(
          'application.applicant_email LIKE :email',
          {
            email: `%${applicant_email}%`,
          },
        );
      }

      query.skip((page - 1) * limit).take(limit);

      const [data, total] = await query.getManyAndCount();

      return {
        success: true,
        message: 'Applications fetched successfully',
        data,
        pagination: {
          total,
          page,
          limit,
          total_pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: 'Failed to fetch applications',
        error: error.message,
      });
    }
  }

  // GET SINGLE
  async findOne(id: number) {
    const application = await this.applicationRepository.findOne({
      where: { id },
      relations: {
        job: true,
        files: true,
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return {
      success: true,
      message: 'Application fetched successfully',
      data: application,
    };
  }

  // UPDATE
  async update(
    id: number,
    dto: UpdateNonUserApplicationDto,
  ) {
    const application = await this.applicationRepository.findOne({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const { files, ...applicationData } = dto;

    Object.assign(application, applicationData);

    await this.applicationRepository.save(application);

    if (files?.length) {
      await this.addFiles(id, { files });
    }

    return this.findOne(id);
  }

  // ADD FILES
  async addFiles(
    applicationId: number,
    dto: AddNonUserApplicationFilesDto,
  ) {
    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const files = dto.files.map((file) =>
      this.fileRepository.create({
        non_user_application_id: applicationId,
        file_path: file.file_path,
        original_name: file.original_name,
      }),
    );

    const savedFiles = await this.fileRepository.save(files);

    return {
      success: true,
      message: 'Application files added successfully',
      data: savedFiles,
    };
  }

  // DELETE FILE
  async removeFile(fileId: number) {
    const file = await this.fileRepository.findOne({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundException('Application file not found');
    }

    await this.fileRepository.remove(file);

    return {
      success: true,
      message: 'Application file deleted successfully',
    };
  }

  // DELETE APPLICATION
  async remove(id: number) {
    const application = await this.applicationRepository.findOne({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    await this.applicationRepository.remove(application);

    return {
      success: true,
      message: 'Application deleted successfully',
    };
  }
}
