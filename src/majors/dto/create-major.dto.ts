import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMajorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}