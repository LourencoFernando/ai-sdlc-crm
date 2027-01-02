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

    test('the products table cuts short only long descriptions (R6, G6)', async ({ page }) => {
      await page.goto('/products');
      await page.getByRole('button', { name: /^Show archived/ }).click();
      await expect(page.locator('tbody tr')).toHaveCount(13);
      const descriptions = await page.locator('tbody td:nth-child(2)').allTextContents();
      const cutOff = await cutOffCells(page);
      expect(cutOff.length).toBeGreaterThan(0);
      expect(cutOff.filter((text) => !descriptions.includes(text!))).toEqual([]);
      const names = page.locator('tbody .name-cell a');
      expect(await names.evaluateAll((all) => all.filter((a) => a.scrollWidth > a.clientWidth).length)).toBe(0);
      const heights = await page.locator('tbody tr').evaluateAll((all) => all.map((row) => row.clientHeight));
      expect(Math.max(...heights)).toBeLessThanOrEqual(49);
    });

    test('a wide table scrolls inside its panel, not the page (G6)', async ({ page }) => {
      for (const path of ['/organizations', '/contacts', '/deals', '/products']) {
        await page.goto(path);
        await expect(page.locator('tbody tr').first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      }
    });

    test('a price and its unit stay on one line on the product page (R7)', async ({ page }) => {
      await page.goto('/products');
      await page.getByRole('link', { name: 'Analytics license' }).click();
      const price = page.getByText('USD 49.50 per user per month');
      await expect(price).toBeVisible();
      expect(await price.evaluate((e) => e.getClientRects().length)).toBe(1);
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

    test('row actions stay inside their column (G6)', async ({ page }) => {
      for (const path of ['/organizations', '/contacts', '/deals', '/products']) {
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

test('the price and unit of a product line up', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('button', { name: 'New product' }).click();
  const form = page.getByRole('dialog', { name: 'New product' });
  const box = async (name: string) => (await form.getByLabel(name, { exact: true }).boundingBox())!;
  await expect
    .poll(async () => {
      const [price, unit] = [await box('Unit price (USD)'), await box('Unit')];
      return Math.abs(price.y - unit.y) + Math.abs(price.height - unit.height);
    })
    .toBeLessThan(1);
});
