import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreatePersonalityDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  personality_name: string;
}