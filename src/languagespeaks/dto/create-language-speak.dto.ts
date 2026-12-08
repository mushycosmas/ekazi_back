import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateLanguageSpeakDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  speak_ability: string;
}