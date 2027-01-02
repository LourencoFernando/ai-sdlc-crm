import { Injectable } from '@nestjs/common';
import type { Person } from '../auth/person';
import { addedNow, peopleIds, peopleInclude } from '../common/added-by';
import { ApiError } from '../common/api-error';
import { byName, nameKey } from '../common/names';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './product.dto';

const productView = { omit: { ...peopleIds, nameKey: true }, include: peopleInclude } as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Archived ones included: the page hides them until asked (R5). */
  async list() {
    return (await this.prisma.product.findMany(productView)).sort(byName);
  }

  async get(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id }, ...productView });
    if (!product) throw ApiError.notFound('Product');
    return product;
  }

  create(dto: CreateProductDto, person: Person) {
    return this.withUniqueName(dto.name, undefined, () =>
      this.prisma.product.create({
        data: { ...dto, nameKey: nameKey(dto.name), ...addedNow(person) },
        ...productView,
      }),
    );
  }

  async update(id: number, dto: UpdateProductDto, person: Person) {
    await this.get(id);
    const renamed = dto.name === undefined ? {} : { nameKey: nameKey(dto.name) };
    return this.withUniqueName(dto.name, id, () =>
      this.prisma.product.update({
        where: { id },
        data: { ...dto, ...renamed, updatedById: person.id },
        ...productView,
      }),
    );
  }

  /** Saves unless another product has the name (R2), also when that one was saved between the check and now. */
  private async withUniqueName<T>(name: string | undefined, id: number | undefined, save: () => Promise<T>) {
    if (name === undefined) return save();
    await this.checkName(name, id);
    try {
      return await save();
    } catch (error) {
      await this.checkName(name, id);
      throw error;
    }
  }

  private async checkName(name: string, exceptId?: number): Promise<void> {
    const owner = await this.prisma.product.findUnique({
      where: { nameKey: nameKey(name) },
      select: { id: true, archived: true },
    });
    if (!owner || owner.id === exceptId) return;
    const message = owner.archived ? 'Already used by an archived product' : 'Already used by another product';
    throw ApiError.conflict(message, { fields: { name: message } });
  }
}
