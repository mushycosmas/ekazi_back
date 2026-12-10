 import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreatePositionLevelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  position_name: string;
}