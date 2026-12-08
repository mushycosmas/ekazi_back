import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateLanguageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  language_name: string;
}