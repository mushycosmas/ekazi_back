import {
    IsNotEmpty,
    IsString,
    IsInt,
    IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEducationLevelDto {

    @IsString()
    @IsNotEmpty()
    education_level: string;
 
}