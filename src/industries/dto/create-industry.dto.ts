import {
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';

export class CreateIndustryDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    industry_name: string;
}