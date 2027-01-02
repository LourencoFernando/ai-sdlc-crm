import type { Page } from '@playwright/test';
import { API_URL, expect, test } from './fixtures';
import { dana, noah, signIn } from './people';
import { openUserMenu } from './theme';

const TAX_RATE_MESSAGE = 'Enter a tax rate from 0 to 100, with up to three decimal places';
const TERMS_MESSAGE = 'Enter a whole number of days from 0 to 365';

const companyName = (page: Page) => page.getByLabel('Company name');
const taxRate = (page: Page) => page.getByLabel('Tax rate');
const terms = (page: Page) => page.getByLabel('Payment terms');

async function openSettings(page: Page): Promise<void> {
  await openUserMenu(page);
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(companyName(page)).toBeVisible();
}

/** Saves, and waits until it's done: the button turns off once there is nothing left to save. */
async function save(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Save', exact: true });
  await button.click();
  await expect(page.getByText('Settings saved').first()).toBeVisible();
  await expect(button).toBeDisabled();
}

test('the settings start as the sample company, and changes are kept (K5, K6, criterion 2)', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  await expect(companyName(page)).toHaveValue('Larkfield Systems');
  await expect(taxRate(page)).toHaveValue('8.875');
  await expect(page.getByText(/^Last changed by Sample data on /)).toBeVisible();

  await companyName(page).fill('Fernbank Software');
  await page.getByLabel('Address').fill('1 Mill Lane\nLeeds');
  await page.getByLabel('Tax label').fill('VAT');
  await taxRate(page).fill('');
  await terms(page).fill('0');
  await page.getByLabel('Quote prefix').fill('Q-2027-');
  await save(page);
  await expect(page.getByText(/^Last changed by Dana Reyes on \w{3} \d+, \d{4} at \d+:\d\d [AP]M$/)).toBeVisible();

  await page.reload();
  await expect(companyName(page)).toHaveValue('Fernbank Software');
  await expect(page.getByLabel('Address')).toHaveValue('1 Mill Lane\nLeeds');
  await expect(page.getByLabel('Tax label')).toHaveValue('VAT');
  // Not set stays blank, and 0 stays 0 (K3).
  await expect(taxRate(page)).toHaveValue('');
  await expect(terms(page)).toHaveValue('0');
  await expect(page.getByLabel('Quote prefix')).toHaveValue('Q-2027-');
  await expect(page.getByLabel('Invoice prefix')).toHaveValue('INV-');
});

test('values out of range are refused, on the page and through the API (K4, criterion 3)', async ({
  page,
  request,
}) => {
  await page.goto('/settings');
  await taxRate(page).fill('150');
  await terms(page).fill('400');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(TAX_RATE_MESSAGE)).toBeVisible();
  await expect(page.getByText(TERMS_MESSAGE)).toBeVisible();
  await expect(taxRate(page)).toBeFocused();

  const data = { phone: '555', taxRate: 150, paymentTermsDays: 400 };
  const refused = await request.patch(`${API_URL}/api/settings`, { data });
  expect(refused.status()).toBe(422);
  expect((await refused.json()).fields).toEqual({ taxRate: TAX_RATE_MESSAGE, paymentTermsDays: TERMS_MESSAGE });
  const kept = await (await request.get(`${API_URL}/api/settings`)).json();
  expect(kept).toMatchObject({ phone: '+1 212 555 0198', taxRate: 8.875, paymentTermsDays: 30 });
});

test('leaving with unsaved changes asks first (K8)', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  await companyName(page).fill('Half typed');
  const question = page.getByRole('alertdialog', { name: 'Discard your changes?' });

  const deals = page.getByRole('link', { name: 'Deals', exact: true });
  await deals.focus();
  await page.keyboard.press('Enter');
  await expect(question.getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(question).toBeHidden();
  await expect(deals).toBeFocused();
  await expect(companyName(page)).toHaveValue('Half typed');

  await page.goBack();
  await expect(question).toBeVisible();
  await expect(page).toHaveURL(/\/settings$/);
  await question.getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

  await openSettings(page);
  await expect(companyName(page)).toHaveValue('Larkfield Systems');
});

test('a deal added from the sidebar leaves what was typed in the settings (K7)', async ({ page }) => {
  await page.goto('/settings');
  await companyName(page).fill('Half typed');
  await page.getByRole('button', { name: 'New deal' }).click();
  const dialog = page.getByRole('dialog', { name: 'New deal' });
  await dialog.getByLabel('Name').fill('Settings deal');
  await dialog.getByRole('combobox', { name: 'Organization' }).fill('Orbitra');
  await page.getByRole('option', { name: 'Orbitra Software' }).click();
  await dialog.getByLabel('Value').fill('100');
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  await expect(dialog).toBeHidden();
  await expect(companyName(page)).toHaveValue('Half typed');
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
});

test.describe('two people', () => {
  test.use({ signedIn: false });

  test('share the same settings, and each sees who changed them (K1, K5, criteria 2 and 4)', async ({ page }) => {
    await page.goto('/settings');
    await signIn(page, dana);
    await companyName(page).fill('Shared Ltd');
    await save(page);
    await openUserMenu(page);
    await page.getByRole('menuitem', { name: 'Sign out' }).click();

    await signIn(page, noah);
    await page.getByRole('textbox', { name: 'Name' }).fill('Noah Kim');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(companyName(page)).toHaveValue('Shared Ltd');
    await expect(page.getByText(/^Last changed by Dana Reyes on /)).toBeVisible();
    await page.getByLabel('Phone').fill('555');
    await save(page);
    await expect(page.getByText(/^Last changed by Noah Kim on /)).toBeVisible();
    await expect(companyName(page)).toHaveValue('Shared Ltd');
  });
});
