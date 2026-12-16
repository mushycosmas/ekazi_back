import { Test, TestingModule } from '@nestjs/testing';
import { NonUserApplicationsService } from './non-user-applications.service';

describe('NonUserApplicationsService', () => {
  let service: NonUserApplicationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NonUserApplicationsService],
    }).compile();

    service = module.get<NonUserApplicationsService>(NonUserApplicationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
