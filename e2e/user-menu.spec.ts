import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { dana, noah, signIn } from './people';
import { chooseTheme, openUserMenu } from './theme';

const html = (page: Page) => page.locator('html');

test('a chosen theme is kept after a refresh, and marked in the menu (U12, criterion 5)', async ({ page }) => {
  await page.goto('/');
  await openUserMenu(page);
  await expect(page.getByRole('menuitemradio', { name: 'Light' })).toBeChecked();
  await page.keyboard.press('Escape');

  await chooseTheme(page, 'Dark');
  await page.reload();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await openUserMenu(page);
  await expect(page.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked();
});

test('System follows the device, while open and after a refresh (G11)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await chooseTheme(page, 'System');
  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await openUserMenu(page);
  await expect(page.getByRole('menuitemradio', { name: 'System' })).toBeChecked();
});

test('a changed name shows on records added before, and in the initials (U6, U7, U10, criterion 7)', async ({
  page,
}) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'New organization' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Older Record Ltd');
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('Older Record');
  await page.getByRole('link', { name: 'Older Record Ltd' }).click();
  await expect(page.getByText('Added by Dana Reyes')).toBeVisible();

  await openUserMenu(page);
  await page.getByRole('menuitem', { name: 'Change name' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change name' });
  await expect(dialog.getByLabel('Name')).toHaveValue('Dana Reyes');
  await dialog.getByLabel('Name').fill('Dana van Kim');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Name saved')).toBeVisible();
  await expect(page.getByText('Added by Dana van Kim')).toBeVisible();
  const button = page.getByRole('button', { name: 'Your menu, Dana van Kim' });
  await expect(button).toHaveText('DK');
  await expect(button).toBeFocused();
});

test.describe('signing out', () => {
  test.use({ signedIn: false });

  test("leaves nothing of the first person's on screen for the second (U13)", async ({ page, context }) => {
    await page.goto('/contacts');
    await signIn(page, dana);
    await expect(page.getByText('Showing 1–25 of 80')).toBeVisible();
    const otherTab = await context.newPage();
    await otherTab.goto('/deals');
    await expect(otherTab.getByText('Showing 1–25 of 60')).toBeVisible();

    await chooseTheme(page, 'Dark');
    await openUserMenu(page);
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    // The session is the browser's, so its other tabs are signed out too.
    await expect(otherTab.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await signIn(page, noah);
    await expect(page.getByRole('heading', { name: "What's your name?" })).toBeVisible();
    await page.getByRole('textbox', { name: 'Name' }).fill('Noah Kim');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('button', { name: 'Your menu, Noah Kim' })).toHaveText('NK');
    await expect(page.getByText(/Dana Reyes|dana@accountable/)).toHaveCount(0);
  });
});
