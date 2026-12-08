 import {
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';

export class CreateCountryDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    name: string;

    @IsOptional()
    @IsString()
    citizenship?: string;

    @IsOptional()
    @IsString()
    country_code?: string;

    @IsOptional()
    @IsString()
    alpha_code?: string;

    @IsOptional()
    @IsString()
    currency?: string;
}