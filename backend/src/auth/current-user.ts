import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequestWithPerson } from './auth.guard';

/** The signed-in person, taken from the token and never from the request (U5). */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<RequestWithPerson>().person,
);
