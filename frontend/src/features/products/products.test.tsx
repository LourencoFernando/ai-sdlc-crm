import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../../api/products';
import { setUnreachable } from '../../app/connection';
import { meta, products } from '../../test/fixtures';
import { renderPage } from '../../test/pages';
import { mockFetch } from '../../test/render';
import { ProductPage } from './ProductPage';
import { ProductsPage } from './ProductsPage';

type Answer = { status?: number; body?: unknown } | 'network';
const [consulting, starter, support] = products;

afterEach(() => {
  vi.unstubAllGlobals();
  setUnreachable(false);
});

/** The products page on a backend that keeps what is archived, and answers other saves with `save`. */
async function openTable(list: Product[] = products, save?: () => Answer) {
  let saved = list;
  const change = (id: number) => (body: unknown) => {
    if (save) return save();
    saved = saved.map((p) => (p.id === id ? { ...p, ...(body as object) } : p));
    return { body: saved.find((p) => p.id === id) };
  };
  const fetched = mockFetch({
    'GET /meta': () => ({ body: meta }),
    'GET /products': () => ({ body: saved }),
    'POST /products': () => save?.() ?? { status: 201, body: consulting },
    'PATCH /products/2': change(2),
    'PATCH /products/3': change(3),
  });
  renderPage(<ProductsPage />, { pattern: '/products', path: '/products' });
  await screen.findByText(/^\d+ products?/);
  return fetched;
}

const names = () =>
  within(screen.getByRole('table', { name: 'Products' }))
    .getAllByRole('link')
    .map((link) => link.textContent);
const showArchived = () => screen.getByRole('button', { name: /^Show archived/ });
const row = (name: RegExp) => screen.getByRole('row', { name });

describe('the products table', () => {
  it('lists the active ones, with the price in dollars and cents and its unit (R5, R6)', async () => {
    await openTable();
    expect(screen.getByText('2 products · 1 archived')).toBeInTheDocument();
    expect(names()).toEqual(['Consulting', 'Support plan']);
    expect(row(/Support plan/)).toHaveTextContent('Support planHelp by email and phoneUSD 49.50Per user per month');
    expect(row(/Consulting/)).toHaveTextContent('Consulting—USD 185.00Per hour');
    expect(screen.queryByText('Archived')).not.toBeInTheDocument();
  });

  it('gives no number of archived ones until the products have loaded', async () => {
    mockFetch({ 'GET /meta': () => ({ body: meta }), 'GET /products': () => ({ body: products }) });
    renderPage(<ProductsPage />, { pattern: '/products', path: '/products' });
    expect(showArchived()).toHaveAccessibleName('Show archived');
    await waitFor(() => expect(showArchived()).toHaveAccessibleName('Show archived 1'));
  });

  it('adds the archived ones, marked, while asked to', async () => {
    await openTable();
    expect(showArchived()).toHaveTextContent('Show archived 1');
    expect(showArchived()).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(showArchived());
    expect(showArchived()).toHaveAttribute('aria-pressed', 'true');
    expect(names()).toEqual(['Consulting', 'Starter license', 'Support plan']);
    expect(within(row(/Starter license/)).getByText('Archived')).toBeInTheDocument();
    await userEvent.click(showArchived());
    expect(names()).toEqual(['Consulting', 'Support plan']);
  });

  it('searches names and descriptions among those shown, and sorts by price', async () => {
    await openTable();
    const box = screen.getByRole('searchbox', { name: 'Search products' });
    await userEvent.type(box, 'PHONE');
    expect(names()).toEqual(['Support plan']);
    await userEvent.clear(box);
    await userEvent.type(box, 'starter');
    expect(screen.getByText('No active products match your search')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await userEvent.click(screen.getByRole('button', { name: 'Unit price' }));
    expect(names()).toEqual(['Support plan', 'Consulting']);
  });

  it('says so when there are none', async () => {
    await openTable([]);
    expect(screen.getByText('No products yet')).toBeInTheDocument();
  });

  it('says so when all are archived, and can still show them', async () => {
    await openTable([starter]);
    expect(screen.getByText('No active products yet')).toBeInTheDocument();
    await userEvent.click(showArchived());
    expect(names()).toEqual(['Starter license']);
  });

  it('opens a product when its row is clicked', async () => {
    await openTable();
    await userEvent.click(screen.getByText('Per user per month'));
    expect(screen.getByRole('status', { name: 'Current path' })).toHaveTextContent('/products/3');
  });

  it('archives and restores straight away (R4)', async () => {
    const { calls } = await openTable();
    await userEvent.click(screen.getByRole('button', { name: 'Archive Support plan' }));
    expect(await screen.findByText('Product archived')).toBeInTheDocument();
    expect(names()).toEqual(['Consulting']);
    await userEvent.click(showArchived());
    await userEvent.click(screen.getByRole('button', { name: 'Restore Support plan' }));
    expect(await screen.findByText('Product restored')).toBeInTheDocument();
    expect(calls.filter((c) => c.method === 'PATCH').map((c) => c.body)).toEqual([
      { archived: true },
      { archived: false },
    ]);
  });

  it.each<[Answer, string]>([
    [{ status: 500 }, "The product wasn't archived. Try again."],
    ['network', "The product wasn't archived. Can't reach Accountable. Check your internet connection."],
  ])('says when archiving fails', async (answer, message) => {
    await openTable(products, () => answer);
    await userEvent.click(screen.getByRole('button', { name: 'Archive Support plan' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(names()).toContain('Support plan');
  });
});

describe('the product form', () => {
  async function openNew(save?: () => Answer) {
    const fetched = await openTable(products, save);
    await userEvent.click(screen.getByRole('button', { name: 'New product' }));
    return { ...fetched, dialog: within(await screen.findByRole('dialog', { name: 'New product' })) };
  }

  it('asks for a name and a price, and starts as each (R1, R8)', async () => {
    const { calls, dialog } = await openNew();
    expect(dialog.getByLabelText('Unit')).toHaveValue('each');
    await userEvent.click(dialog.getByRole('button', { name: 'Add product' }));
    expect(await dialog.findByText('Enter a name')).toBeInTheDocument();
    expect(dialog.getByText('Enter a price such as 49.50, up to 10,000,000.00')).toBeInTheDocument();
    await userEvent.type(dialog.getByLabelText('Unit price (USD)'), '1.005');
    expect(dialog.getByLabelText('Unit price (USD)')).toHaveAttribute('aria-invalid', 'true');
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('sends the price in cents', async () => {
    const { calls, dialog } = await openNew();
    await userEvent.type(dialog.getByLabelText('Name'), ' Audit ');
    await userEvent.type(dialog.getByLabelText('Unit price (USD)'), '1,200.5');
    await userEvent.selectOptions(dialog.getByLabelText('Unit'), 'Per day');
    await userEvent.click(dialog.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByText('Product added')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({
      name: 'Audit',
      unitPriceCents: 120_050,
      unit: 'day',
      description: null,
    });
  });

  it("edits without sending whether it's archived (R5)", async () => {
    const { calls } = await openTable();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Support plan' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Edit product' }));
    const price = dialog.getByLabelText('Unit price (USD)');
    expect(price).toHaveValue('49.50');
    await userEvent.clear(price);
    await userEvent.type(price, '55');
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Product saved')).toBeInTheDocument();
    const { name, unit, description } = support;
    expect(calls.find((c) => c.method === 'PATCH')!.body).toEqual({ name, unit, description, unitPriceCents: 5_500 });
  });

  it("shows the backend's errors under their fields, and keeps what was typed (R2)", async () => {
    const fields = { name: 'Already used by an archived product', unitPriceCents: 'Too much' };
    const { dialog } = await openNew(() => ({ status: 409, body: { detail: 'No', fields } }));
    await userEvent.type(dialog.getByLabelText('Name'), 'Starter license');
    await userEvent.type(dialog.getByLabelText('Unit price (USD)'), '5');
    await userEvent.click(dialog.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(dialog.getByLabelText('Name')).toHaveAccessibleDescription(fields.name));
    expect(dialog.getByLabelText('Unit price (USD)')).toHaveAccessibleDescription(fields.unitPriceCents);
    expect(dialog.getByLabelText('Name')).toHaveValue('Starter license');
  });
});

describe('a product page (R7)', () => {
  function openPage(product: Product | null) {
    const fetched = mockFetch({
      'GET /meta': () => ({ body: meta }),
      'GET /products/2': () => (product ? { body: product } : { status: 404, body: { detail: 'Product not found' } }),
      'PATCH /products/2': (body) => ({ body: { ...product, ...(body as object) } }),
    });
    renderPage(<ProductPage />, { pattern: '/products/:id', path: '/products/2' });
    return fetched;
  }

  it('shows the price with its unit, the description and who added it', async () => {
    openPage({ ...support, id: 2 });
    expect(await screen.findByRole('heading', { level: 1, name: 'Support plan' })).toBeInTheDocument();
    expect(screen.getByText('USD 49.50 per user per month')).toBeInTheDocument();
    expect(screen.getByText('Help by email and phone')).toBeInTheDocument();
    expect(screen.getByText('Added by Noah Kim')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archive' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('marks an archived one, which can be restored and edited', async () => {
    const { calls } = openPage(starter);
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(await screen.findByText('Product restored')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PATCH')!.body).toEqual({ archived: false });
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(await screen.findByRole('dialog', { name: 'Edit product' })).toBeInTheDocument();
  });

  it("says when it doesn't exist", async () => {
    openPage(null);
    expect(await screen.findByRole('heading', { name: "This product doesn't exist" })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });
});
