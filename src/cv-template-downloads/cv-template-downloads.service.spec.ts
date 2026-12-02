import { Test, TestingModule } from '@nestjs/testing';
import { CvTemplateDownloadsService } from './cv-template-downloads.service';

describe('CvTemplateDownloadsService', () => {
  let service: CvTemplateDownloadsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CvTemplateDownloadsService],
    }).compile();

    service = module.get<CvTemplateDownloadsService>(CvTemplateDownloadsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
