import { request } from './client';

/** The signed-in person. The name is null until they give it (U6). */
export interface Me {
  id: string;
  name: string | null;
  email: string;
}

export interface Person extends Me {
  name: string;
}

export const me = {
  get: () => request<Me>('GET', '/me'),
  saveName: (name: string) => request<Person>('PUT', '/me', { name }),
};

export const meKey = (personId: string | null | undefined) => ['me', personId] as const;
