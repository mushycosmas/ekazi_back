import {
    IsNotEmpty,
    IsString,
    IsOptional,
    IsInt,
    MaxLength,
} from 'class-validator';

export class CreateCollegeDto {
    @IsOptional()
    @IsInt()
    region_id: number;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    town: string;

    @IsOptional()
    @IsString()
    @MaxLength(45)
    reg: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    college_name: string;

    @IsOptional()
    @IsString()
    @MaxLength(256)
    status?: string | null;
}