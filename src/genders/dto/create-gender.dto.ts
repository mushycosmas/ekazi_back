import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateGenderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  gender_name: string;
}