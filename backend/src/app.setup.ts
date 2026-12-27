import { INestApplication } from '@nestjs/common';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { jsonOnly } from './common/json-only';
import { serveFrontend } from './common/serve-frontend';
import { createValidationPipe } from './common/validation';

/** Settings shared by the real app and the API tests. */
export function configureApp(app: INestApplication, frontendDir: string | null = null): void {
  if (frontendDir) serveFrontend(app, frontendDir);
  app.use(jsonOnly);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
}
