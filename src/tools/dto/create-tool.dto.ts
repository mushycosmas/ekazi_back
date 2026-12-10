import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateToolDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  tool_name: string;
}