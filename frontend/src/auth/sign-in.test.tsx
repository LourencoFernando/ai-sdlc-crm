import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../api/client';
import { setUnreachable } from '../app/connection';
import { createQueryClient } from '../app/query-client';
import type * as AuthClientModule from './auth-client';
import { SessionGate } from './SessionGate';
import { useSession } from './session';

// These tests use the real auth client, a new one each time, and answer its calls and the backend's.
const holder = vi.hoisted(() => ({ auth: undefined as unknown }));
vi.mock('./auth-client', () => ({
  get auth() {
    return holder.auth;
  },
}));

const KEY = 'accountable.session';
const DANA = { id: 'dana-id', email: 'dana@accountable.example' };
const NOAH = { id: 'noah-id', email: 'noah@accountable.example' };

/** A token the client can read; only its shape matters here, because the backend checks it. */
function token(person: { id: string }, label: string) {
  const encode = (v: object) => btoa(JSON.stringify(v)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'ES256' })}.${encode({ sub: person.id, label })}.c2ln`;
}
function session(person: typeof DANA, label = 'first', expiresIn = 3600) {
  return {
    access_token: token(person, label),
    refresh_token: `refresh-${label}`,
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    user: { ...person, aud: 'authenticated', role: 'authenticated' },
  };
}
const signedInAs = (saved: object) => localStorage.setItem(KEY, JSON.stringify(saved));

type Answer = { status: number; body?: unknown } | 'network';
let answers: Record<string, (init: RequestInit) => Answer>;
let calls: { route: string; authorization: string | null }[];

beforeEach(async () => {
  const { createAuth } = await vi.importActual<typeof AuthClientModule>('./auth-client');
  holder.auth = createAuth('http://auth.test', 'public');
  calls = [];
  answers = {
    'POST logout': () => ({ status: 204 }),
    'GET /api/me': () => ({ status: 200, body: { ...DANA, name: 'Dana Reyes' } }),
    'GET /api/organizations': () => ({ status: 200, body: [{ id: 1 }] }),
  };
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const grant = /grant_type=(\w+)/.exec(url)?.[1];
    const route = `${init.method ?? 'GET'} ${grant ?? (url.includes('/logout') ? 'logout' : url)}`;
    calls.push({ route, authorization: new Headers(init.headers).get('Authorization') });
    const answer = answers[route]?.(init) ?? { status: 404, body: {} };
    if (answer === 'network') throw new TypeError('Failed to fetch');
    return new Response(answer.status === 204 ? null : JSON.stringify(answer.body), {
      status: answer.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  setUnreachable(false);
  localStorage.clear();
});

function Inside() {
  const { person, signOut } = useSession();
  const { data } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => request<unknown[]>('GET', '/organizations'),
  });
  return (
    <>
      <p>Hello {person.name}</p>
      <p>{data ? `${data.length} loaded` : 'Loading'}</p>
      <button onClick={signOut}>Sign out</button>
    </>
  );
}

function renderGate() {
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <SessionGate>
        <Inside />
      </SessionGate>
    </QueryClientProvider>,
  );
  return client;
}

async function fillAndSubmit() {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: DANA.email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('signing in (U1–U4)', () => {
  it('shows the sign-in screen and asks the backend for nothing while signed out', async () => {
    renderGate();
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText(/Hello/)).not.toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('signs in and shows the page', async () => {
    answers['POST password'] = () => ({ status: 200, body: session(DANA) });
    renderGate();
    await fillAndSubmit();
    expect(await screen.findByText('Hello Dana Reyes')).toBeInTheDocument();
    expect(calls.find((c) => c.route === 'GET /api/me')?.authorization).toBe(`Bearer ${token(DANA, 'first')}`);
  });

  it.each<[string, Answer, string]>([
    [
      'a wrong password',
      { status: 400, body: { code: 'invalid_credentials', msg: 'x' } },
      "That email and password don't match.",
    ],
    ['no connection', 'network', "Can't reach the sign-in service. Check your internet connection."],
    [
      'a failing service',
      { status: 502, body: {} },
      "Can't reach the sign-in service. Check your internet connection.",
    ],
    [
      'too many tries',
      { status: 429, body: { code: 'over_request_rate_limit', msg: 'x' } },
      'Too many attempts. Wait a few minutes, then try again.',
    ],
  ])('says what went wrong with %s, and keeps the email', async (_, answer, message) => {
    answers['POST password'] = () => answer;
    renderGate();
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Email')).toHaveValue(DANA.email);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
  });

  it('asks for both fields before trying', async () => {
    renderGate();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('remembers the session', async () => {
    signedInAs(session(DANA));
    renderGate();
    expect(await screen.findByText('Hello Dana Reyes')).toBeInTheDocument();
  });

  it('renews a session that ran out', async () => {
    signedInAs(session(DANA, 'old', -60));
    answers['POST refresh_token'] = () => ({ status: 200, body: session(DANA, 'renewed') });
    renderGate();
    expect(await screen.findByText('Hello Dana Reyes')).toBeInTheDocument();
    expect(calls.find((c) => c.route === 'GET /api/me')?.authorization).toBe(`Bearer ${token(DANA, 'renewed')}`);
  });

  it("shows the sign-in screen when the session can't be renewed, as for someone removed", async () => {
    signedInAs(session(DANA, 'old', -60));
    answers['POST refresh_token'] = () => ({ status: 400, body: { code: 'refresh_token_not_found', msg: 'x' } });
    renderGate();
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('shows the sign-in screen when the backend refuses the token, even a new one', async () => {
    signedInAs(session(DANA));
    answers['POST refresh_token'] = () => ({ status: 200, body: session(DANA, 'renewed') });
    answers['GET /api/me'] = () => ({ status: 401, body: { detail: 'Sign in to continue' } });
    renderGate();
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
  });

  it("says when Accountable can't be reached, and Retry carries on (G9)", async () => {
    signedInAs(session(DANA));
    const working = answers['GET /api/me'];
    answers['GET /api/me'] = () => ({ status: 503, body: { detail: "Can't reach the database" } });
    renderGate();
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach Accountable");
    answers['GET /api/me'] = working;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Hello Dana Reyes')).toBeInTheDocument();
  });
});

describe('signing out (U13)', () => {
  it('shows the sign-in screen, ends the session and drops everything loaded', async () => {
    signedInAs(session(DANA));
    const client = renderGate();
    await screen.findByText('1 loaded');
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    expect(client.getQueryData(['organizations'])).toBeUndefined();
    expect(localStorage.getItem(KEY)).toBeNull();
    await waitFor(() => expect(calls.map((c) => c.route)).toContain('POST logout'));
  });

  it('works without a connection', async () => {
    signedInAs(session(DANA));
    answers['POST logout'] = () => 'network';
    renderGate();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('the first sign-in (U6)', () => {
  beforeEach(() => {
    signedInAs(session(NOAH));
    answers['GET /api/me'] = () => ({ status: 200, body: { ...NOAH, name: null } });
  });
  const giveName = async (name: string) => {
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: name } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  };

  it('asks for a name before showing anything else, and saves it', async () => {
    const saved = vi.fn();
    answers['PUT /api/me'] = (init) => {
      saved(JSON.parse(String(init.body)));
      return { status: 200, body: { ...NOAH, name: 'Noah Kim' } };
    };
    renderGate();
    expect(await screen.findByRole('heading', { name: "What's your name?" })).toBeInTheDocument();
    expect(calls.map((c) => c.route)).not.toContain('GET /api/organizations');
    await giveName('  Noah Kim ');
    expect(await screen.findByText('Hello Noah Kim')).toBeInTheDocument();
    expect(saved).toHaveBeenCalledWith({ name: 'Noah Kim' });
  });

  it.each([
    ['   ', 'Enter your name'],
    ['x'.repeat(81), 'Use 80 characters or fewer'],
  ])('refuses "%s"', async (name, message) => {
    renderGate();
    await giveName(name);
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("keeps what was typed when it can't be saved", async () => {
    answers['PUT /api/me'] = () => 'network';
    renderGate();
    await giveName('Noah Kim');
    expect(await screen.findByRole('alert')).toHaveTextContent("Your changes weren't saved.");
    expect(screen.getByLabelText('Name')).toHaveValue('Noah Kim');
  });

  it('lets the person sign out instead', async () => {
    renderGate();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
  });
});
