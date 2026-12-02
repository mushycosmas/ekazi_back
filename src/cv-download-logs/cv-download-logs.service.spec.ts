import { Test, TestingModule } from '@nestjs/testing';
import { CvDownloadLogsService } from './cv-download-logs.service';

describe('CvDownloadLogsService', () => {
  let service: CvDownloadLogsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CvDownloadLogsService],
    }).compile();

    service = module.get<CvDownloadLogsService>(CvDownloadLogsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
