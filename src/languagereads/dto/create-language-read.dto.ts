import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateLanguageReadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  read_ability: string;
}