import { PartialType } from '@nestjs/mapped-types';
import { CreateSalaryRangeDto } from './create-salary-range.dto';

export class UpdateSalaryRangeDto extends PartialType(CreateSalaryRangeDto) {}