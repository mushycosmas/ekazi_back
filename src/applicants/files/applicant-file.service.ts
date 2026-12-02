import {
    Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApplicantFile } from 'src/entities/applicant-file.entity';
import { Repository } from 'typeorm';


@Injectable()
export class ApplicantFileService {

    constructor(
        @InjectRepository(ApplicantFile)
        private readonly applicantFileRepository:
            Repository<ApplicantFile>,
    ) { }

    async storeFile(
        applicantId: number,
        file: Express.Multer.File,
        filePath: string,
    ) {
        const fileUrl =
            `https://backend.ekazi.co.tz/${filePath}`;

        const applicantFile =
            this.applicantFileRepository.create({
                applicant_id: applicantId,
                file_name: file.originalname,
                file_path: filePath,
                file_url: fileUrl,
                mime_type: file.mimetype,
                file_size: file.size,
            });

        const saved =
            await this.applicantFileRepository.save(
                applicantFile,
            );

        return {
            success: true,
            message: 'File uploaded successfully',
            data: {
                id: saved.id,
                applicant_id: saved.applicant_id,
                file_name: saved.file_name,
                file_url: saved.file_url,
                mime_type: saved.mime_type,
                file_size: saved.file_size,
                created_at: saved.created_at,
            },
        };
    }
}