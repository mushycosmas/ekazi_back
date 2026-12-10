import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateProficiencyDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  proficiency_name: string;
}