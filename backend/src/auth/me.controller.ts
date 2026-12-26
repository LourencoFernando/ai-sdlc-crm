import { Body, Controller, Get, Put } from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../common/validation';
import { PrismaService } from '../prisma/prisma.service';
import { AllowUnnamed } from './auth.guard';
import { CurrentUser } from './current-user';
import type { SignedInPerson } from './person';

const NAME_MESSAGE = 'Enter your name';

export class SaveNameDto {
  @Trim()
  @IsString({ message: NAME_MESSAGE })
  @IsNotEmpty({ message: NAME_MESSAGE })
  @MaxLength(80, { message: 'Use 80 characters or fewer' })
  name: string;
}

@AllowUnnamed()
@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  get(@CurrentUser() person: SignedInPerson): SignedInPerson {
    return person;
  }

  /** Saves the signed-in person's own name, the first time and when they change it (U6). */
  @Put()
  async saveName(@CurrentUser() { id, email }: SignedInPerson, @Body() { name }: SaveNameDto): Promise<SignedInPerson> {
    await this.prisma.user.upsert({ where: { id }, create: { id, name }, update: { name } });
    return { id, name, email };
  }
}
