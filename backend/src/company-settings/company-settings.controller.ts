import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user';
import type { Person } from '../auth/person';
import { UpdateCompanySettingsDto } from './company-settings.dto';
import { CompanySettingsService } from './company-settings.service';

@Controller('settings')
export class CompanySettingsController {
  constructor(private readonly settings: CompanySettingsService) {}

  @Get()
  get() {
    return this.settings.get();
  }

  @Patch()
  update(@Body() dto: UpdateCompanySettingsDto, @CurrentUser() person: Person) {
    return this.settings.update(dto, person);
  }
}
