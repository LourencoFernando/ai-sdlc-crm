import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AllowUnnamed } from '../auth/auth.guard';
import { resolveToday } from '../common/today';
import { PrismaService } from '../prisma/prisma.service';
import { clearRecords } from '../seed/clear';
import { seedDatabase } from '../seed/seed-database';

interface ResetBody {
  today?: string;
  empty?: boolean;
  /** The made-up people who have already given their name. */
  people?: { id: string; name: string }[];
}

/** Only loaded when ACCOUNTABLE_TEST=1: lets each end-to-end test start from fresh sample data and people. */
@AllowUnnamed()
@Controller('test')
export class TestSupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('reset')
  @HttpCode(204)
  async reset(@Body() body: ResetBody): Promise<void> {
    const today = resolveToday(body?.today);
    await this.prisma.$transaction(async (tx) => {
      await clearRecords(tx);
      await tx.user.deleteMany();
      await tx.user.createMany({ data: (body?.people ?? []).map(({ id, name }) => ({ id, name })) });
    });
    if (!body?.empty) await seedDatabase(this.prisma, today);
  }
}
