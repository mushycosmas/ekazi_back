 import {
    IsInt,
    IsNotEmpty,
    IsString,
} from 'class-validator';

export class CreateCoverLetterPdfDto {

  git 

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsInt()
    @IsNotEmpty()
    applicantId: number;
}