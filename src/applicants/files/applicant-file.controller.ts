 import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  BadRequestException,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { SanctumGuard } from 'src/auth/guards/sanctum.guard';
import { Users } from 'src/entities/users.entity';
import { ApplicantFileService } from './applicant-file.service';
import { multerConfig } from 'src/common/upload/multer.config';

@Controller('applicant')
export class ApplicantFileController {
  constructor(
    private readonly applicantFileService: ApplicantFileService,
  ) {}

  /**
   * ==========================================
   * UPLOAD APPLICANT FILE
   *
   * POST /api/applicant/file
   * ==========================================
   */
 @Post('file')
@UseGuards(SanctumGuard)
@UseInterceptors(
  FileInterceptor(
    'file',
    multerConfig('other_file'),
  ),
)
async uploadFile(
  @Req() req: any,
  @UploadedFile() file?: Express.Multer.File,
) {
  if (!file) {
    throw new BadRequestException('File is required');
  }

  try {
    const filePath = this.getRelativeFilePath(file.path);

    return await this.applicantFileService.storeFile(
      req.user.id,
      file,
      filePath,
    );
  } catch (error) {
    await this.removeUploadedFile(file);
    throw error;
  }
}

  private getRelativeFilePath(filePath: string): string {
    return filePath.replace(/\\/g, '/');
  }

  private async removeUploadedFile(
    file?: Express.Multer.File,
  ) {
    if (!file?.path) {
      return;
    }

    try {
      const fs = await import('fs/promises');
      await fs.unlink(file.path);
    } catch {
      // Ignore if file does not exist
    }
  }
}