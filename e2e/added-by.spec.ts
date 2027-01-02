import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const details = (page: Page) => page.getByRole('region', { name: 'Details' });

test('a new organization, contact, deal, activity and product show who added them (U8, U9, criterion 3)', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog');

  await page.goto('/organizations');
  await page.getByRole('button', { name: 'New organization' }).click();
  await dialog.getByLabel('Name').fill('Credited Co');
  await dialog.getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('Credited');
  await page.getByRole('link', { name: 'Credited Co' }).click();
  await expect(details(page).getByText('Added by Dana Reyes')).toBeVisible();

  await page.getByRole('button', { name: 'New contact' }).click();
  await dialog.getByLabel('First name').fill('Cleo');
  await dialog.getByLabel('Last name').fill('Credited');
  await dialog.getByRole('button', { name: 'Add contact' }).click();
  await page.getByRole('link', { name: 'Cleo Credited' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cleo Credited' })).toBeVisible();
  await expect(details(page).getByText('Added by Dana Reyes')).toBeVisible();

  await page.getByRole('region', { name: 'Deals' }).getByRole('button', { name: 'New deal' }).click();
  await dialog.getByLabel('Name').fill('Credited deal');
  await dialog.getByLabel('Value').fill('5000');
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  await page.getByRole('link', { name: 'Credited deal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Credited deal' })).toBeVisible();
  await expect(details(page).getByText('Added by Dana Reyes')).toBeVisible();

  await page.getByRole('button', { name: 'Log activity' }).click();
  await dialog.getByLabel('Description').fill('Credited call');
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  const entry = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').filter({ hasText: 'Credited call' });
  await expect(entry.getByText('Added by Dana Reyes')).toBeVisible();

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  const recent = page.getByRole('region', { name: 'Recent activity' });
  await expect(recent.getByRole('listitem').filter({ hasText: 'Credited call' })).toContainText('Added by Dana Reyes');

  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await page.getByRole('button', { name: 'New product' }).click();
  await dialog.getByLabel('Name').fill('Credited product');
  await dialog.getByLabel('Unit price (USD)').fill('5');
  await dialog.getByRole('button', { name: 'Add product' }).click();
  await page.getByRole('link', { name: 'Credited product' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Credited product' })).toBeVisible();
  await expect(details(page).getByText('Added by Dana Reyes')).toBeVisible();
});

test('the sample data was added by Sample data', async ({ page }) => {
  await page.goto('/deals');
  await page.locator('tbody tr').first().click();
  await expect(details(page).getByText('Added by Sample data')).toBeVisible();
});
