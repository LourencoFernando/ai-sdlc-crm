/** Whoever a valid token belongs to. The name is null until they give it (U6). */
export interface SignedInPerson {
  id: string;
  name: string | null;
  email: string;
}

/** Someone who has given their name, which every route but `/api/me` requires. */
export interface Person extends SignedInPerson {
  name: string;
}
