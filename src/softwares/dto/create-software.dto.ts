import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateSoftwareDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  software_name: string;
}