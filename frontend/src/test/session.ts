import { vi } from 'vitest';
import type { Session } from '../auth/session';

/** A signed-in person with a name, for tests of what's behind the gate. */
export const readySession: Session = {
  person: { id: 'dana', name: 'Dana Reyes', email: 'dana@accountable.example' },
  saveName: async () => {},
  signOut: async () => {},
};

/** Stands in for `auth-client`, already signed in as Dana. The sign-in tests use the real one instead. */
export const readyAuth = {
  signIn: vi.fn(async () => 'signed-in' as const),
  signOut: vi.fn(async () => {}),
  accessToken: vi.fn(async (): Promise<string | null> => 'a-token'),
  renew: vi.fn(async (): Promise<string | null> => null),
  onChange: vi.fn((callback: (personId: string | null) => void) => {
    callback('dana');
    return () => {};
  }),
};
