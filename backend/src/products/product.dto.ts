import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Trim, TrimToNull } from '../common/validation';
import { UNITS, type Unit } from './units';

export const MAX_PRICE_CENTS = 1_000_000_000;

const NAME_MESSAGE = 'Enter a name';
const NAME_LENGTH_MESSAGE = 'Use 200 characters or fewer';
const DESCRIPTION_LENGTH_MESSAGE = 'Use 10,000 characters or fewer';
const PRICE_MESSAGE = 'Enter a price from USD 0.00 to USD 10,000,000.00';
const UNIT_MESSAGE = 'Choose a unit from the list';

const sent = (_: unknown, value: unknown) => value !== undefined;

export class CreateProductDto {
  @Trim()
  @IsString({ message: NAME_MESSAGE })
  @IsNotEmpty({ message: NAME_MESSAGE })
  @MaxLength(200, { message: NAME_LENGTH_MESSAGE })
  name: string;

  @TrimToNull()
  @IsOptional()
  @IsString()
  @MaxLength(10_000, { message: DESCRIPTION_LENGTH_MESSAGE })
  description?: string | null;

  @IsInt({ message: PRICE_MESSAGE })
  @Min(0, { message: PRICE_MESSAGE })
  @Max(MAX_PRICE_CENTS, { message: PRICE_MESSAGE })
  unitPriceCents: number;

  @IsIn(UNITS, { message: UNIT_MESSAGE })
  unit: Unit;
}

export class UpdateProductDto {
  @Trim()
  @ValidateIf(sent)
  @IsString({ message: NAME_MESSAGE })
  @IsNotEmpty({ message: NAME_MESSAGE })
  @MaxLength(200, { message: NAME_LENGTH_MESSAGE })
  name?: string;

  @TrimToNull()
  @IsOptional()
  @IsString()
  @MaxLength(10_000, { message: DESCRIPTION_LENGTH_MESSAGE })
  description?: string | null;

  @ValidateIf(sent)
  @IsInt({ message: PRICE_MESSAGE })
  @Min(0, { message: PRICE_MESSAGE })
  @Max(MAX_PRICE_CENTS, { message: PRICE_MESSAGE })
  unitPriceCents?: number;

  @ValidateIf(sent)
  @IsIn(UNITS, { message: UNIT_MESSAGE })
  unit?: Unit;

  @ValidateIf(sent)
  @IsBoolean({ message: 'Send true or false' })
  archived?: boolean;
}
