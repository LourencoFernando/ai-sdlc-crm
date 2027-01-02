import { applyDecorators } from '@nestjs/common';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { Trim, TrimToNull } from '../common/validation';
import { isTaxRate } from './tax-rate';

export const COMPANY_NAME_MESSAGE = 'Enter the company name';
const EMAIL_MESSAGE = 'Enter a valid email address';
const TAX_RATE_MESSAGE = 'Enter a tax rate from 0 to 100, with up to three decimal places';
const PAYMENT_TERMS_MESSAGE = 'Enter a whole number of days from 0 to 365';
const PREFIX_MESSAGE = 'Use up to 10 letters, digits and hyphens';
const PREFIX = /^[A-Za-z0-9-]{1,10}$/;

const UpTo = (length: number) => MaxLength(length, { message: `Use up to ${length} characters` });

/** Text that can be left blank, which is saved as null: not set (K3). */
const OptionalText = (length: number) =>
  applyDecorators(TrimToNull(), IsOptional(), UpTo(length), IsString({ message: 'Enter text' }));

const OptionalPrefix = () => applyDecorators(TrimToNull(), IsOptional(), Matches(PREFIX, { message: PREFIX_MESSAGE }));

const IsTaxRate = () =>
  ValidateBy({ name: 'isTaxRate', validator: { validate: isTaxRate } }, { message: TAX_RATE_MESSAGE });

/** The settings to change. One left out stays as it is, and null means not set (K3, K7). */
export class UpdateCompanySettingsDto {
  @Trim()
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: COMPANY_NAME_MESSAGE })
  @IsNotEmpty({ message: COMPANY_NAME_MESSAGE })
  @UpTo(200)
  companyName?: string;

  @OptionalText(500)
  address?: string | null;

  @TrimToNull()
  @IsOptional()
  @IsEmail({}, { message: EMAIL_MESSAGE })
  email?: string | null;

  @OptionalText(50)
  phone?: string | null;

  @OptionalText(50)
  taxLabel?: string | null;

  @IsOptional()
  @IsTaxRate()
  taxRate?: number | null;

  @IsOptional()
  @IsInt({ message: PAYMENT_TERMS_MESSAGE })
  @Min(0, { message: PAYMENT_TERMS_MESSAGE })
  @Max(365, { message: PAYMENT_TERMS_MESSAGE })
  paymentTermsDays?: number | null;

  @OptionalPrefix()
  quotePrefix?: string | null;

  @OptionalPrefix()
  invoicePrefix?: string | null;
}
