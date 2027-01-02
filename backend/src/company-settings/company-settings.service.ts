import { Injectable } from '@nestjs/common';
import type { Person } from '../auth/person';
import { ApiError } from '../common/api-error';
import { PrismaService } from '../prisma/prisma.service';
import { COMPANY_NAME_MESSAGE, UpdateCompanySettingsDto } from './company-settings.dto';
import { toPercent, toThousandths } from './tax-rate';

/** There is one set of settings, so its row always has the same id (K1). */
export const SETTINGS_ID = 1;

const SHOWN = {
  companyName: true,
  address: true,
  email: true,
  phone: true,
  taxLabel: true,
  taxRateThousandths: true,
  paymentTermsDays: true,
  quotePrefix: true,
  invoicePrefix: true,
  updatedBy: { select: { id: true, name: true } },
  updatedAt: true,
} as const;

const NOT_SAVED = {
  companyName: null,
  address: null,
  email: null,
  phone: null,
  taxLabel: null,
  taxRate: null,
  paymentTermsDays: null,
  quotePrefix: null,
  invoicePrefix: null,
  updatedBy: null,
  updatedAt: null,
};

@Injectable()
export class CompanySettingsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every value is null until the first save (K6). */
  async get() {
    const saved = await this.prisma.companySettings.findUnique({ where: { id: SETTINGS_ID }, select: SHOWN });
    if (!saved) return NOT_SAVED;
    const { taxRateThousandths: rate, ...rest } = saved;
    return { ...rest, taxRate: rate === null ? null : toPercent(rate) };
  }

  /**
   * Writes only the settings sent, in one statement and without reading them first, so two people
   * changing different ones at the same time both keep their changes (K7).
   */
  async update(dto: UpdateCompanySettingsDto, person: Person) {
    const sendsSomething = Object.values(dto).some((value) => value !== undefined);
    if (sendsSomething) await this.save(dto, person);
    return this.get();
  }

  private async save({ companyName, taxRate, ...rest }: UpdateCompanySettingsDto, person: Person): Promise<void> {
    const changes = {
      ...rest,
      taxRateThousandths: typeof taxRate === 'number' ? toThousandths(taxRate) : taxRate,
      updatedById: person.id,
    };
    const where = { id: SETTINGS_ID };
    if (companyName !== undefined) {
      await this.prisma.companySettings.upsert({
        where,
        create: { ...where, companyName, ...changes },
        update: { companyName, ...changes },
      });
      return;
    }
    const { count } = await this.prisma.companySettings.updateMany({ where, data: changes });
    if (count === 0) throw ApiError.invalid({ companyName: COMPANY_NAME_MESSAGE });
  }
}
