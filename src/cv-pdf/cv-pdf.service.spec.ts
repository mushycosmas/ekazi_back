import { Test, TestingModule } from '@nestjs/testing';
import { CvPdfService } from './cv-pdf.service';

describe('CvPdfService', () => {
  let service: CvPdfService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CvPdfService],
    }).compile();

    service = module.get<CvPdfService>(CvPdfService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
