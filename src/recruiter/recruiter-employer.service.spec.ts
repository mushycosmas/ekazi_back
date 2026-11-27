import { Test, TestingModule } from '@nestjs/testing';
import { RecruiterEmployerService } from './recruiter-employer.service';

describe('RecruiterEmployerService', () => {
  let service: RecruiterEmployerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RecruiterEmployerService],
    }).compile();

    service = module.get<RecruiterEmployerService>(RecruiterEmployerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
