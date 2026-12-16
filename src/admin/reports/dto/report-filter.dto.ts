 
import {
  IsDateString,
  IsOptional,
  IsIn,
} from 'class-validator';

export class ReportFilterDto {
  @IsOptional()
  @IsIn(['this_month', 'last_month', 'this_year', 'custom'])
  period?: string = 'this_month';

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;
}
