import { Test, TestingModule } from '@nestjs/testing';
import { CvPdfController } from './cv-pdf.controller';

describe('CvPdfController', () => {
  let controller: CvPdfController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CvPdfController],
    }).compile();

    controller = module.get<CvPdfController>(CvPdfController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
