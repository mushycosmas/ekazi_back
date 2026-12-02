 import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  InjectRepository,
} from '@nestjs/typeorm';

import {
  Repository,
} from 'typeorm';

import {
  CvTemplateDownload,
} from 'src/entities/cv-template-download.entity';

import {
  CreateCvTemplateDownloadDto,
} from './dto/create-cv-template-download.dto';

@Injectable()
export class CvTemplateDownloadsService {
  constructor(
    @InjectRepository(CvTemplateDownload)
    private readonly repository: Repository<CvTemplateDownload>,
  ) {}

  /**
   * Create a template download record
   */
  async create(
    dto: CreateCvTemplateDownloadDto,
  ) {
    const existing =
      await this.repository.findOne({
        where: {
          template_id: dto.template_id,
        },
      });

    if (existing) {
      return {
        success: false,
        message:
          'Template download record already exists',
        data: existing,
      };
    }

    const template =
      this.repository.create({
        template_id: dto.template_id,
        template_name: dto.template_name,
        download_count: 0,
      });

    const saved =
      await this.repository.save(template);

    return {
      success: true,
      message:
        'CV template download record created successfully',
      data: saved,
    };
  }

  /**
   * Get all templates
   */
  async findAll() {
    const templates =
      await this.repository.find({
        order: {
          download_count: 'DESC',
        },
      });

    return {
      success: true,
      message:
        'CV template download records retrieved successfully',
      data: templates,
    };
  }

  /**
   * Get one template
   */
  async findOne(id: number) {
    const template =
      await this.repository.findOne({
        where: {
          id,
        },
      });

    if (!template) {
      throw new NotFoundException(
        'CV template download record not found',
      );
    }

    return {
      success: true,
      message:
        'CV template download record retrieved successfully',
      data: template,
    };
  }

  /**
   * Get by template ID
   */
  async findByTemplateId(
    templateId: number,
  ) {
    const template =
      await this.repository.findOne({
        where: {
          template_id: templateId,
        },
      });

    if (!template) {
      return {
        success: true,
        message:
          'No download record found for this template',
        data: {
          template_id: templateId,
          download_count: 0,
        },
      };
    }

    return {
      success: true,
      message:
        'Template download count retrieved successfully',
      data: template,
    };
  }

  /**
   * Increment template download count
   *
   * Used when an actual CV is downloaded.
   */
   async increment(
  dto: CreateCvTemplateDownloadDto,
) {
  let template =
    await this.repository.findOne({
      where: {
        template_id: dto.template_id,
      },
    });

  if (!template) {
    template =
      this.repository.create({
        template_id: dto.template_id,
        template_name: dto.template_name,
        download_count: 1,
      });

    const saved =
      await this.repository.save(template);

    return {
      success: true,
      message:
        'CV template download record created and count initialized',
      data: saved,
    };
  }

  template.download_count =
    Number(template.download_count || 0) + 1;

  template.template_name =
    dto.template_name;

  const saved =
    await this.repository.save(template);

  return {
    success: true,
    message:
      'CV template download count incremented successfully',
    data: saved,
  };
}

  /**
   * Get total downloads
   */
  async getTotalDownloads() {
    const result =
      await this.repository
        .createQueryBuilder('template')
        .select(
          'COALESCE(SUM(template.download_count), 0)',
          'total',
        )
        .getRawOne();

    return {
      success: true,
      message:
        'Total CV template downloads retrieved successfully',
      total_downloads: Number(
        result?.total || 0,
      ),
    };
  }

  /**
   * Delete record
   */
  async remove(id: number) {
    const template =
      await this.repository.findOne({
        where: {
          id,
        },
      });

    if (!template) {
      throw new NotFoundException(
        'CV template download record not found',
      );
    }

    await this.repository.remove(template);

    return {
      success: true,
      message:
        'CV template download record deleted successfully',
    };
  }

  /**
   * Reset download count
   */
  async resetCount(
    templateId: number,
  ) {
    const template =
      await this.repository.findOne({
        where: {
          template_id: templateId,
        },
      });

    if (!template) {
      throw new NotFoundException(
        'CV template download record not found',
      );
    }

    template.download_count = 0;

    const saved =
      await this.repository.save(template);

    return {
      success: true,
      message:
        'CV template download count reset successfully',
      data: saved,
    };
  }
}