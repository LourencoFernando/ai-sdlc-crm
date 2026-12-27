import { expect, type Page } from '@playwright/test';
import madeUpPeople from '../scripts/made-up-people.json';
import { PORTS } from './ports';

/** The local stand-in for Supabase Auth, started by playwright.config.ts. */
export const AUTH_URL = `http://127.0.0.1:${PORTS.auth}`;

/** What the frontend needs to use the stand-in. */
export const AUTH_ENV = { SUPABASE_URL: AUTH_URL, SUPABASE_PUBLISHABLE_KEY: 'local' };

/** Dana has given a name; Noah hasn't yet. */
export const [dana, noah] = madeUpPeople as { id: string; email: string; password: string; name: string | null }[];

export interface AuthSession {
  access_token: string;
}

/** Signs in without the browser, which gives the session the app would keep. */
export async function signInDirectly({ email, password }: { email: string; password: string }): Promise<AuthSession> {
  const res = await fetch(`${AUTH_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Signing in gave ${res.status}`);
  return (await res.json()) as AuthSession;
}

/** Signs in on the sign-in screen. */
export async function signIn(page: Page, { email, password }: { email: string; password: string }): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
