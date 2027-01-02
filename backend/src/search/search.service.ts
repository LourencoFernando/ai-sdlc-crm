import { Injectable } from '@nestjs/common';
import { search, searchText } from '../domain/search';
import { PrismaService } from '../prisma/prisma.service';

const NONE = { total: 0, results: [] };

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  /** Reads the names and matches them in code, so SQLite and Postgres find the same records. */
  async find(typed: unknown) {
    const text = searchText(typed);
    if (text === null) return { organizations: NONE, contacts: NONE, deals: NONE, products: NONE };

    const organization = { select: { id: true, name: true } };
    const [organizations, contacts, deals, products] = await Promise.all([
      this.prisma.organization.findMany({ select: { id: true, name: true, industry: true } }),
      this.prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true, organization } }),
      this.prisma.deal.findMany({ select: { id: true, name: true, stage: true, organization } }),
      this.prisma.product.findMany({
        where: { archived: false },
        select: { id: true, name: true, unitPriceCents: true, unit: true },
      }),
    ]);
    const people = contacts.map((c) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      organization: c.organization,
    }));
    return {
      organizations: search(organizations, text),
      contacts: search(people, text),
      deals: search(deals, text),
      products: search(products, text),
    };
  }
}
