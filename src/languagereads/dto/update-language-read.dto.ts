import { PartialType } from '@nestjs/mapped-types';
import { CreateLanguageReadDto } from './create-language-read.dto';

export class UpdateLanguageReadDto extends PartialType(
  CreateLanguageReadDto,
) {}