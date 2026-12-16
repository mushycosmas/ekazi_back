import { Test, TestingModule } from '@nestjs/testing';
import { NonUserApplicationsController } from './non-user-applications.controller';

describe('NonUserApplicationsController', () => {
  let controller: NonUserApplicationsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NonUserApplicationsController],
    }).compile();

    controller = module.get<NonUserApplicationsController>(NonUserApplicationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
