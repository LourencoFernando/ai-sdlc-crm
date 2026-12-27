import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { me, meKey } from '../api/me';
import { setUnreachable, useUnreachable } from '../app/connection';
import { refreshAll } from '../app/query-client';
import { Unreachable } from '../app/Unreachable';
import { auth } from './auth-client';
import { NamePage } from './NamePage';
import { SessionContext, type Session } from './session';
import { SignInPage } from './SignInPage';

/** Shows the app only to someone signed in who has given their name (U1, U6). */
export function SessionGate({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const personId = useSignedInPersonId();
  const unreachable = useUnreachable();
  const { data, isError } = useQuery({
    queryKey: meKey(personId),
    queryFn: me.get,
    enabled: Boolean(personId),
    staleTime: Infinity,
  });

  const actions = useMemo(
    () => ({
      signOut: () => auth.signOut(),
      saveName: async (name: string) => {
        client.setQueryData(meKey(personId), await me.saveName(name));
        // The new name shows on everything they added (U10).
        await refreshAll(client);
      },
    }),
    [client, personId],
  );
  const session = useMemo<Session | null>(
    () => (data?.name ? { person: { ...data, name: data.name }, ...actions } : null),
    [data, actions],
  );

  if (personId === null) return <SignInPage />;
  if (session) {
    return (
      <SessionContext.Provider value={session}>
        <Fragment key={personId}>{children}</Fragment>
      </SessionContext.Provider>
    );
  }
  if (data) return <NamePage {...actions} />;
  return unreachable || isError ? <Unreachable /> : null;
}

/**
 * Who is signed in: undefined until it's known, null for nobody. When it changes, everything
 * loaded is dropped, so one person's data never stays in memory for the next (U13).
 */
function useSignedInPersonId(): string | null | undefined {
  const client = useQueryClient();
  const [personId, setPersonId] = useState<string | null>();
  const current = useRef(personId);

  useEffect(
    () =>
      auth.onChange((id) => {
        if (id === current.current) return;
        current.current = id;
        client.clear();
        setUnreachable(false);
        setPersonId(id);
      }),
    [client],
  );
  return personId;
}
