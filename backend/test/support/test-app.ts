import * as fs from 'node:fs';
import * as path from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { PrismaService } from '../../src/prisma/prisma.service';
import { DANA, TestSignIn } from './sign-in';

let counter = 0;

/** Copies the migrated template to a fresh file and points ACCOUNTABLE_DB at it. */
export function freshDatabase(): string {
  const template = process.env.ACCOUNTABLE_TEST_TEMPLATE_DB;
  if (!template) throw new Error('The Jest global setup did not create a template database');
  const file = path.join(path.dirname(template), `test-${process.pid}-${Date.now()}-${counter++}.db`);
  fs.copyFileSync(template, file);
  process.env.ACCOUNTABLE_DB = file;
  return file;
}

export interface TestApp {
  app: INestApplication;
  prisma: PrismaService;
  dbFile: string;
  signIn: TestSignIn;
  /** Dana's token, which `api()` sends unless told otherwise. */
  token: string;
  close(): Promise<void>;
}

interface TestAppOptions {
  testSupport?: boolean;
  /** Who has already given their name. Dana, unless told otherwise. */
  people?: { id: string; name: string }[];
  frontendDir?: string;
}

/** A Nest app on its own fresh database with its own sign-in, set up like the real one. */
export async function createTestApp({
  testSupport,
  people = [DANA],
  frontendDir,
}: TestAppOptions = {}): Promise<TestApp> {
  const dbFile = freshDatabase();
  const signIn = await TestSignIn.start();
  process.env.ACCOUNTABLE_AUTH_URL = signIn.url;
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.create({ testSupport })],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, frontendDir);
  await app.init();
  const prisma = app.get(PrismaService);
  await prisma.user.createMany({ data: people.map(({ id, name }) => ({ id, name })) });
  return {
    app,
    prisma,
    dbFile,
    signIn,
    token: await signIn.token(),
    async close() {
      await app.close();
      await signIn.stop();
      fs.rmSync(dbFile, { force: true });
    },
  };
}
