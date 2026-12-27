import { expect, type Page } from '@playwright/test';

export const openUserMenu = (page: Page) => page.getByRole('button', { name: /^Your menu/ }).click();

/** Chooses a theme from the user menu, which stays open, then closes it. */
export async function chooseTheme(page: Page, name: 'Light' | 'Dark' | 'System'): Promise<void> {
  await openUserMenu(page);
  const choice = page.getByRole('menuitemradio', { name });
  await choice.click();
  await expect(choice).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
}
