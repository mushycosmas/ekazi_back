
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateCvPdfDto {
    @IsString()
    @IsNotEmpty()
    template: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsInt()
    applicantId: number;
}
