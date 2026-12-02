import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

import { Type } from 'class-transformer';

export class CreateCvTemplateDownloadDto {
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  template_id: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  template_name: string;
}