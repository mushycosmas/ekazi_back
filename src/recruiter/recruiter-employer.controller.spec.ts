import { Test, TestingModule } from '@nestjs/testing';
import { RecruiterEmployerController } from './recruiter-employer.controller';

describe('RecruiterEmployerController', () => {
  let controller: RecruiterEmployerController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecruiterEmployerController],
    }).compile();

    controller = module.get<RecruiterEmployerController>(RecruiterEmployerController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
