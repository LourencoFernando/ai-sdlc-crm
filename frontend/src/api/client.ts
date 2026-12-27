import { auth } from '../auth/auth-client';

/** A refusal from the backend, carrying its `{detail, fields}` body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
    readonly fields: Record<string, string> = {},
    readonly body: Record<string, unknown> = {},
  ) {
    super(detail);
    this.name = 'ApiError';
  }
}

/** The backend didn't answer, or can't reach the database: the network is down, or one of them is (G9). */
export class UnreachableError extends Error {
  constructor() {
    super("Can't reach Accountable. Check your internet connection.");
    this.name = 'UnreachableError';
  }
}

export function isUnreachable(error: unknown): error is UnreachableError {
  return error instanceof UnreachableError;
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await sendSignedIn(method, path, body);
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  // Our backend always answers errors in JSON; anything else came from a proxy with no backend behind it.
  if (res.status === 503) throw new UnreachableError();
  if (!isJson && (res.status >= 500 || res.status === 404) && !res.ok) throw new UnreachableError();
  if (res.status === 204) return undefined as T;
  const data = isJson ? await res.json() : undefined;
  if (!res.ok) {
    const b = (data ?? {}) as Record<string, unknown>;
    throw new ApiError(
      res.status,
      String(b.detail ?? 'Something went wrong'),
      (b.fields as Record<string, string>) ?? {},
      b,
    );
  }
  return data as T;
}

/**
 * Sends the request with the person's token. If the backend refuses it, the token is renewed once,
 * and if that doesn't help the session ends, which shows the sign-in screen (U4).
 */
async function sendSignedIn(method: string, path: string, body: unknown): Promise<Response> {
  const res = await reach(async () => send(method, path, body, await auth.accessToken()));
  if (res.status !== 401) return res;
  const token = await reach(() => auth.renew());
  const again = token ? await reach(() => send(method, path, body, token)) : res;
  if (again.status === 401) await auth.signOut();
  return again;
}

function send(method: string, path: string, body: unknown, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** Neither the backend nor the sign-in service answers with an exception, so one means there's no connection. */
async function reach<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch {
    throw new UnreachableError();
  }
}
