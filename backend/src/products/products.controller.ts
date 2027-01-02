import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user';
import type { Person } from '../auth/person';
import { IdPipe } from '../common/id.pipe';
import { CreateProductDto, UpdateProductDto } from './product.dto';
import { ProductsService } from './products.service';

/** Products are archived, never deleted, so there is no DELETE (R4). */
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list() {
    return this.products.list();
  }

  @Post()
  create(@Body() dto: CreateProductDto, @CurrentUser() person: Person) {
    return this.products.create(dto, person);
  }

  @Get(':id')
  get(@Param('id', IdPipe) id: number) {
    return this.products.get(id);
  }

  @Patch(':id')
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateProductDto, @CurrentUser() person: Person) {
    return this.products.update(id, dto, person);
  }
}
