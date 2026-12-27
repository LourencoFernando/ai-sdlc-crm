import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user';
import type { Person } from '../auth/person';
import { IdPipe } from '../common/id.pipe';
import { CreateOrganizationDto, UpdateOrganizationDto } from './organization.dto';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  list() {
    return this.organizations.list();
  }

  @Post()
  create(@Body() dto: CreateOrganizationDto, @CurrentUser() person: Person) {
    return this.organizations.create(dto, person);
  }

  @Get(':id')
  get(@Param('id', IdPipe) id: number) {
    return this.organizations.get(id);
  }

  @Patch(':id')
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateOrganizationDto, @CurrentUser() person: Person) {
    return this.organizations.update(id, dto, person);
  }

  @Get(':id/delete-preview')
  deletePreview(@Param('id', IdPipe) id: number) {
    return this.organizations.deletePreview(id);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@Param('id', IdPipe) id: number, @CurrentUser() person: Person) {
    return this.organizations.delete(id, person);
  }
}
