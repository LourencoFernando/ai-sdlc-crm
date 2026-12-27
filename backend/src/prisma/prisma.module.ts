import { Global, Module, OnModuleDestroy } from '@nestjs/common';
import { readSettings } from '../config/settings';
import { createPrismaClient } from './create-client';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [{ provide: PrismaService, useFactory: () => createPrismaClient(readSettings().database) }],
  exports: [PrismaService],
})
export class PrismaModule implements OnModuleDestroy {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
