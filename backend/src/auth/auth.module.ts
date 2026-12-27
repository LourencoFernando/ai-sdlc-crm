import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { readSettings } from '../config/settings';
import { AuthGuard } from './auth.guard';
import { MeController } from './me.controller';
import { TokenVerifier } from './token-verifier';

@Module({
  controllers: [MeController],
  providers: [
    { provide: TokenVerifier, useFactory: () => new TokenVerifier(readSettings().authUrl) },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
