import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCompanySizeDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    status?: number;
}