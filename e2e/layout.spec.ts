import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

/** The text of every table cell whose content is wider than the cell. */
const cutOffCells = (page: Page) =>
  page
    .locator('tbody td:not(.actions)')
    .evaluateAll((cells) => cells.filter((c) => c.scrollWidth > c.clientWidth).map((c) => c.textContent));

for (const width of [1024, 1280, 1440]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('the deals table cuts nothing off (G6)', async ({ page }) => {
      await page.goto('/deals');
      await expect(page.locator('tbody tr').first()).toBeVisible();
      await page.getByLabel('Rows per page').selectOption('100');
      await expect(page.locator('tbody tr')).toHaveCount(60);
      expect(await cutOffCells(page)).toEqual([]);
    });

    test('the stage blocks stay inside their panel, with their text (B5, G6)', async ({ page }) => {
      await page.goto('/');
      const blocks = page.locator('.stage-block');
      await expect(blocks).toHaveCount(4);
      const row = (await page.locator('.stage-blocks').boundingBox())!;
      const last = (await blocks.last().boundingBox())!;
      expect(last.x + last.width).toBeLessThanOrEqual(row.x + row.width + 0.5);
      const cutOff = blocks.evaluateAll((all) => all.filter((b) => b.scrollWidth > b.clientWidth).length);
      expect(await cutOff).toBe(0);
    });

    test('the company settings keep two columns and cut nothing off (G6)', async ({ page }) => {
      await page.goto('/settings');
      await expect(page.getByLabel('Company name')).toBeVisible();
      const box = async (name: string) => (await page.getByRole('region', { name }).boundingBox())!;
      const [company, tax, documents] = [await box('Company'), await box('Tax'), await box('Quotes and invoices')];
      expect(tax.x).toBeGreaterThan(company.x + company.width);
      expect(tax.y).toBeCloseTo(company.y, 0);
      expect(documents.x).toBeCloseTo(tax.x, 0);
      expect(documents.x + documents.width).toBeLessThanOrEqual(width);
      const cutOff = await page
        .locator('main input, main .field-label, main h2')
        .evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
      expect(cutOff).toEqual([]);
    });

    test('row actions stay inside their column (G6)', async ({ page }) => {
      for (const path of ['/organizations', '/contacts', '/deals']) {
        await page.goto(path);
        const cell = page.locator('td.actions').first();
        const edit = cell.getByRole('button').first();
        await expect(edit).toBeVisible();
        expect((await edit.boundingBox())!.x, path).toBeGreaterThanOrEqual((await cell.boundingBox())!.x);
      }
    });
  });
}

test('fields side by side in a dialog line up', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New deal' }).click();
  const form = page.getByRole('dialog', { name: 'New deal' });
  const top = async (name: string | RegExp) => (await form.getByLabel(name).boundingBox())!.y;
  // The dialog moves a little as it opens.
  await expect.poll(async () => Math.abs((await top('Organization')) - (await top(/Main contact/)))).toBeLessThan(0.5);
});
