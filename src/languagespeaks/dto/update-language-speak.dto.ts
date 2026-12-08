import { PartialType } from '@nestjs/mapped-types';
import { CreateLanguageSpeakDto } from './create-language-speak.dto';

export class UpdateLanguageSpeakDto extends PartialType(
  CreateLanguageSpeakDto,
) {}