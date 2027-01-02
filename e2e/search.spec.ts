import { test, expect } from './fixtures';
import { contacts, deals, organizations, products } from './api';

/** The middle of a name in the other case, so it's neither the start nor typed the same way. */
const part = (name: string) => name.slice(1).toUpperCase();

test('finds an organization, a contact, a deal and a product from any page, and opens each (F1–F5, criterion 4)', async ({
  page,
  request,
}) => {
  const box = page.getByRole('combobox', { name: 'Search by name' });
  const organization = (await organizations(request))[3];
  const contact = (await contacts(request))[5];
  const deal = (await deals(request))[7];
  const product = (await products(request)).find((p) => !p.archived)!;
  const contactName = `${contact.firstName} ${contact.lastName}`;

  await page.goto('/pipeline');
  await box.fill(part(organization.name));
  const results = page.getByRole('listbox', { name: 'Results' });
  await results.getByRole('group', { name: 'Organizations' }).getByText(organization.name, { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: organization.name })).toBeVisible();
  await expect(page).toHaveURL(`/organizations/${organization.id}`);
  await expect(box).toHaveValue('');

  await box.fill(part(contactName));
  await results.getByRole('group', { name: 'Contacts' }).getByText(contactName, { exact: true }).click();
  await expect(page).toHaveURL(`/contacts/${contact.id}`);

  await box.fill(part(deal.name));
  await results.getByRole('group', { name: 'Deals' }).getByText(deal.name, { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: deal.name })).toBeVisible();
  await expect(page).toHaveURL(`/deals/${deal.id}`);

  await box.fill(part(product.name));
  await results.getByRole('group', { name: 'Products' }).getByText(product.name, { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await expect(page).toHaveURL(`/products/${product.id}`);
});

test('works from the keyboard, and says when nothing matches (F6, F7)', async ({ page, request }) => {
  const box = page.getByRole('combobox', { name: 'Search by name' });
  const organization = (await organizations(request))[0];
  await page.goto('/');
  await box.fill('no such record');
  await expect(page.locator('.search-message')).toHaveText('Nothing matches "no such record".');

  await box.fill(organization.name);
  await expect(page.getByRole('option', { selected: true })).toContainText(organization.name);
  await box.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL(`/organizations/${organization.id}`);
});
