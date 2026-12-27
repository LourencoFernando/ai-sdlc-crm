import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { readSettings } from './config/settings';
import { seedOnStart } from './seed/seed-on-start';

async function bootstrap(): Promise<void> {
  const { frontendDir } = readSettings();
  const app = await NestFactory.create(AppModule.create(), { logger: ['error', 'warn'] });
  configureApp(app, frontendDir);
  await seedOnStart(app);
  const port = Number(process.env.PORT ?? 3100);
  await app.listen(port, '127.0.0.1');
  console.log(`Accountable API listening on http://127.0.0.1:${port}/api`);
}

bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
