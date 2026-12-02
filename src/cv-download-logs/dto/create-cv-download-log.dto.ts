import {
  IsInt,
  IsOptional,
  IsString,
  IsNotEmpty,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCvDownloadLogDto {
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  template_id: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  template_name: string;
 
}