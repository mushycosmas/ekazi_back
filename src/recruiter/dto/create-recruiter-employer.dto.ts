import {
  IsEmail,
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRecruiterEmployerDto {

  // =========================================
  // CONTACT PERSON
  // =========================================

  @IsEmail()
  email: string;

  @IsString()
  first_name: string;

  @IsOptional()
  @IsString()
  middle_name?: string;

  @IsString()
  last_name: string;

  @IsString()
  phone: string;


  // =========================================
  // COMPANY
  // =========================================

  @IsString()
  name: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  type?: number;

  @IsOptional()
  @IsString()
  client_type?: string;

  @IsOptional()
  @IsString()
  additional_info?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  tin?: string;

  @IsOptional()
  @IsString()
  business?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  type_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  industry_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  company_size_id?: number;

  @IsOptional()
  @IsDateString()
  founded_year?: string;


  // =========================================
  // ADDRESS
  // =========================================

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  country_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  region_id?: number;

  @IsOptional()
  @IsString()
  sub_location?: string;

  @IsOptional()
  @IsString()
  location_notes?: string;


  // =========================================
  // COMPANY CONTACT
  // =========================================

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  extra_communication?: string;

  @IsOptional()
  @IsString()
  fax?: string;

  @IsOptional()
  @IsString()
  attachment?: string;
}