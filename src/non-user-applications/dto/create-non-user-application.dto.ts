
import {
  IsInt,
  IsEmail,
  IsString,
  IsOptional,
  IsNotEmpty,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateNonUserApplicationFileDto {
  @IsString()
  @IsNotEmpty()
  file_path: string;

  @IsString()
  @IsNotEmpty()
  original_name: string;
}

export class CreateNonUserApplicationDto {
  @Type(() => Number)
  @IsInt()
  job_id: number;

  @IsEmail()
  applicant_email: string;

  @IsString()
  @IsNotEmpty()
  application_type: string;

  @IsOptional()
  @IsString()
  full_name?: string | null;

  @IsOptional()
  @IsString()
  phone?: string | null;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsOptional()
  @IsString()
  attachment?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateNonUserApplicationFileDto)
  files?: CreateNonUserApplicationFileDto[];
}
