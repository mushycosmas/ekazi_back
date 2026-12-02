import { Test, TestingModule } from '@nestjs/testing';
import { CvTemplateDownloadsController } from './cv-template-downloads.controller';

describe('CvTemplateDownloadsController', () => {
  let controller: CvTemplateDownloadsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CvTemplateDownloadsController],
    }).compile();

    controller = module.get<CvTemplateDownloadsController>(CvTemplateDownloadsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
