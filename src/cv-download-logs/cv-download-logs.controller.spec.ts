import { Test, TestingModule } from '@nestjs/testing';
import { CvDownloadLogsController } from './cv-download-logs.controller';

describe('CvDownloadLogsController', () => {
  let controller: CvDownloadLogsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CvDownloadLogsController],
    }).compile();

    controller = module.get<CvDownloadLogsController>(CvDownloadLogsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
