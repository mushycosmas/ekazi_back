
import { PartialType } from '@nestjs/mapped-types';
import { CreateNonUserApplicationDto } from './create-non-user-application.dto';

export class UpdateNonUserApplicationDto extends PartialType(
  CreateNonUserApplicationDto,
) {}
