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

    @IsString()
    @IsNotEmpty()
    citizenship?: string;


    @IsString()
    @IsNotEmpty()
    country_code?: string;

    @IsString()
    @IsNotEmpty()
    alpha_code?: string;


    @IsString()
    @IsNotEmpty()
    currency?: string;
}