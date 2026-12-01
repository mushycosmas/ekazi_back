import { Test, TestingModule } from '@nestjs/testing';
import { ApplicantFileService } from './applicant-file.service';

describe('ApplicantFileService', () => {
  let service: ApplicantFileService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApplicantFileService],
    }).compile();

    service = module.get<ApplicantFileService>(ApplicantFileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
