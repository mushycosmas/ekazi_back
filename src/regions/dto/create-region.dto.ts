import {
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRegionDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    region_name: string;

    @IsOptional()
    @IsString()
    slug?: string;

    @Type(() => Number)
    @IsInt()
    @IsNotEmpty()
    country_id: number;
}