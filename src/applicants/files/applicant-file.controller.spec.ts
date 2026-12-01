import { Test, TestingModule } from '@nestjs/testing';
import { ApplicantFileController } from './applicant-file.controller';

describe('ApplicantFileController', () => {
  let controller: ApplicantFileController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApplicantFileController],
    }).compile();

    controller = module.get<ApplicantFileController>(ApplicantFileController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
