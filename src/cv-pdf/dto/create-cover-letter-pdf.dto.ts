 import {
    IsInt,
    IsNotEmpty,
    IsString,
} from 'class-validator';

export class CreateCoverLetterPdfDto {

    @IsString()
    @IsNotEmpty()
    template: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsInt()
    @IsNotEmpty()
    applicantId: number;
}