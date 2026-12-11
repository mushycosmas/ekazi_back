import { PartialType } from '@nestjs/mapped-types';
import { CreateRecruiterEmployerDto } from './create-recruiter-employer.dto';

export class UpdateRecruiterEmployerDto extends PartialType(
  CreateRecruiterEmployerDto,
) {}