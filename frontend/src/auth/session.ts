import { createContext, useContext } from 'react';
import type { Person } from '../api/me';

export interface Session {
  person: Person;
  saveName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const SessionContext = createContext<Session | null>(null);

/** The signed-in person. Everything inside the gate has one. */
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a signed-in person');
  return session;
}
