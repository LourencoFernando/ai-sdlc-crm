import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';
import { PrismaService } from '../prisma/prisma.service';
import type { SignedInPerson } from './person';
import { TokenVerifier } from './token-verifier';

export type RequestWithPerson = Request & { person: SignedInPerson };

const UNNAMED = 'allowUnnamed';

/** Lets in someone who hasn't given their name yet. */
export const AllowUnnamed = () => SetMetadata(UNNAMED, true);

/** On every route: 401 without a valid token, and 403 until the person has given their name (U5, U6). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenVerifier,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithPerson>();
    const { id, email } = await this.tokens.verify(bearerToken(request));
    const user = await this.prisma.user.findUnique({ where: { id }, select: { name: true } });
    request.person = { id, email, name: user?.name ?? null };

    const allowsUnnamed = this.reflector.getAllAndOverride<boolean>(UNNAMED, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!user && !allowsUnnamed) throw new ApiError(403, 'Give your name first');
    return true;
  }
}

function bearerToken(request: Request): string {
  const [scheme, token] = (request.headers.authorization ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) throw new ApiError(401, 'Sign in to continue');
  return token;
}
