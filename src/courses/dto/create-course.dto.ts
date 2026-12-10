import {
    IsNotEmpty,
    IsString,
    IsInt,
    MaxLength,
    Min,
    IsOptional,
} from 'class-validator';

export class CreateCourseDto {

    @IsOptional()
    @IsInt()
    @Min(1)
    education_level_id: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    programme_category_id: number;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    course_name: string;
}