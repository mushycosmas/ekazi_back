import {
  IsInt,
  IsNotEmpty,
  Min,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isHighGreaterThanLow', async: false })
class IsHighGreaterThanLow implements ValidatorConstraintInterface {
  validate(high: number, args: ValidationArguments) {
    const object = args.object as CreateSalaryRangeDto;
    return typeof high === 'number' && high > object.low;
  }

  defaultMessage() {
    return 'High salary must be greater than low salary';
  }
}

export class CreateSalaryRangeDto {
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  low: number;

  @IsNotEmpty()
  @IsInt()
  @Min(1)
  @Validate(IsHighGreaterThanLow)
  high: number;
}