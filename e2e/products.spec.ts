import { test, expect } from './fixtures';

test('add, find, edit, archive and restore a product (R1–R6, criterion 2)', async ({ page }) => {
  await page.goto('/products');
  await expect(page.getByText('11 products · 2 archived')).toBeVisible();
  const rows = page.getByRole('table', { name: 'Products' }).locator('tbody tr');
  const tableSearch = page.getByRole('searchbox', { name: 'Search products' });
  const topBar = page.getByRole('combobox', { name: 'Search by name' });
  const toast = page.getByTestId('toast').last();

  // Add
  await page.getByRole('button', { name: 'New product' }).click();
  const dialog = page.getByRole('dialog', { name: 'New product' });
  await dialog.getByLabel('Name').fill('Security audit');
  await dialog.getByLabel('Unit price (USD)').fill('1,200.5');
  await dialog.getByLabel('Unit', { exact: true }).selectOption('Per day');
  await dialog.getByLabel('Description').fill('A review of access and backups');
  await dialog.getByRole('button', { name: 'Add product' }).click();
  await expect(toast).toHaveText(/Product added/);
  await expect(dialog).toBeHidden();

  // Find it in the table by its description, and change its price
  await tableSearch.fill('BACKUPS');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('USD 1,200.50');
  await expect(rows.first()).toContainText('Per day');
  await page.getByRole('button', { name: 'Edit Security audit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit product' });
  await expect(edit.getByLabel('Unit price (USD)')).toHaveValue('1200.50');
  await edit.getByLabel('Unit price (USD)').fill('1350');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(toast).toHaveText(/Product saved/);
  await expect(rows.first()).toContainText('USD 1,350.00');

  // Archive it: it leaves the table and the top bar's search
  await page.getByRole('button', { name: 'Archive Security audit' }).click();
  await expect(toast).toHaveText(/Product archived/);
  await expect(page.getByText('No active products match your search')).toBeVisible();
  await topBar.fill('security audit');
  await expect(page.locator('.search-message')).toHaveText('Nothing matches "security audit".');
  await topBar.fill('');

  // It's still archived after a refresh, and shown only when asked for
  await page.reload();
  await expect(page.getByText('11 products · 3 archived')).toBeVisible();
  await expect(rows).toHaveCount(11);
  await page.getByRole('button', { name: /^Show archived/ }).click();
  await expect(rows).toHaveCount(14);
  const audit = rows.filter({ hasText: 'Security audit' });
  await expect(audit.getByText('Archived', { exact: true })).toBeVisible();

  // Restore it, and open it from the top bar
  await page.getByRole('button', { name: 'Restore Security audit' }).click();
  await expect(toast).toHaveText(/Product restored/);
  await expect(audit.getByText('Archived', { exact: true })).toHaveCount(0);
  await topBar.fill('security audit');
  await page.getByRole('group', { name: 'Products' }).getByText('Security audit').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Security audit' })).toBeVisible();
  await expect(page.getByText('USD 1,350.00 per day')).toBeVisible();
});

test('a name already in use is refused under the field, and what was typed stays (R2, criterion 4)', async ({
  page,
}) => {
  await page.goto('/products');
  await page.getByRole('button', { name: 'New product' }).click();
  const dialog = page.getByRole('dialog', { name: 'New product' });
  const name = dialog.getByLabel('Name');
  await dialog.getByLabel('Unit price (USD)').fill('49.50');
  for (const [typed, message] of [
    ['CONSULTING', 'Already used by another product'],
    ['starter LICENSE', 'Already used by an archived product'],
  ]) {
    await name.fill(typed);
    await dialog.getByRole('button', { name: 'Add product' }).click();
    await expect(name).toHaveAccessibleDescription(message);
    await expect(name).toHaveValue(typed);
  }
  await expect(dialog.getByLabel('Unit price (USD)')).toHaveValue('49.50');
});
