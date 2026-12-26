import { AuthClient, isAuthApiError, isAuthRetryableFetchError } from '@supabase/auth-js';

export type SignInResult = 'signed-in' | 'mismatch' | 'unreachable' | 'too-many';

/**
 * Signing in through Supabase Auth, or its local stand-in: the library keeps the session in this
 * browser and renews it, across tabs too. Renewing throws when the sign-in service can't be reached,
 * which says nothing about the session, so nobody is signed out for losing their connection.
 */
export function createAuth(url: string, key: string) {
  let client: InstanceType<typeof AuthClient> | undefined;
  const supabase = () =>
    (client ??= new AuthClient({
      url: `${url}/auth/v1`,
      headers: { apikey: key },
      storageKey: 'accountable.session',
      detectSessionInUrl: false,
    }));

  return {
    async signIn(email: string, password: string): Promise<SignInResult> {
      const { error } = await supabase().signInWithPassword({ email, password });
      if (!error) return 'signed-in';
      if (isAuthApiError(error)) return error.status === 429 ? 'too-many' : 'mismatch';
      return 'unreachable';
    },

    /** Ends the session in this browser only, even without a connection (U13). */
    async signOut(): Promise<void> {
      await supabase().signOut({ scope: 'local' });
    },

    /** The token to send, renewed first if it's about to run out. Null when nobody is signed in. */
    async accessToken(): Promise<string | null> {
      const { data, error } = await supabase().getSession();
      if (isAuthRetryableFetchError(error)) throw error;
      return data.session?.access_token ?? null;
    },

    /** A new token, for when the backend refuses the current one. Null when it can't be renewed. */
    async renew(): Promise<string | null> {
      const { data, error } = await supabase().refreshSession();
      if (isAuthRetryableFetchError(error)) throw error;
      return data.session?.access_token ?? null;
    },

    /** Calls back with who is signed in, now and whenever it changes, in another tab too. */
    onChange(callback: (personId: string | null) => void): () => void {
      const { data } = supabase().onAuthStateChange((_event, session) => callback(session?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },
  };
}

export const auth = createAuth(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_PUBLISHABLE_KEY);
