import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateKnowledgeDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  knowledge_name: string;
}