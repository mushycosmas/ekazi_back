
import {
  IsArray,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateNonUserApplicationFileDto } from './create-non-user-application.dto';

export class AddNonUserApplicationFilesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateNonUserApplicationFileDto)
  files: CreateNonUserApplicationFileDto[];
}
