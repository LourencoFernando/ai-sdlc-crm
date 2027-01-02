import { test, expect, API_URL } from './fixtures';
import { deals } from './api';
import { dana, noah, signIn } from './people';

test.use({ signedIn: false });

test('signed out, every page shows only the sign-in screen, and the backend refuses (U1, criterion 2)', async ({
  page,
  playwright,
}) => {
  for (const address of ['/', '/organizations', '/contacts/1', '/deals', '/pipeline', '/products', '/nowhere']) {
    await page.goto(address);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
  }
  const stranger = await playwright.request.newContext();
  expect((await stranger.get(`${API_URL}/api/deals`)).status()).toBe(401);
  await stranger.dispose();
});

test.describe('a wrong password', () => {
  test.use({ allowedErrors: [/status of 400|^400$/] });

  test('is refused with the same message as an unknown email, and the right one works (U2)', async ({ page }) => {
    await page.goto('/');
    for (const wrong of [
      { email: dana.email, password: 'not it' },
      { email: 'nobody@accountable.example', password: dana.password },
    ]) {
      await signIn(page, wrong);
      await expect(page.getByRole('alert')).toHaveText("That email and password don't match.");
      await expect(page.getByLabel('Email')).toHaveValue(wrong.email);
    }
    await signIn(page, dana);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });
});

test('signing in lands on the page asked for, and lasts through a reload (U3, U4)', async ({ page, request }) => {
  const deal = (await deals(request))[0];
  await page.goto(`/deals/${deal.id}`);
  await signIn(page, dana);
  await expect(page.getByRole('heading', { level: 1, name: deal.name })).toBeVisible();
  await expect(page).toHaveURL(`/deals/${deal.id}`);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: deal.name })).toBeVisible();
});

test('the first sign-in asks for a name before anything else, once (U6)', async ({ page }) => {
  await page.goto('/contacts');
  await signIn(page, noah);
  await expect(page.getByRole('heading', { name: "What's your name?" })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Enter your name')).toBeVisible();
  await page.getByRole('textbox', { name: 'Name' }).fill('Noah Kim');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Showing 1–25 of 80')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Showing 1–25 of 80')).toBeVisible();
});
