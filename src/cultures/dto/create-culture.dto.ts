import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCultureDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  culture_name: string;
}