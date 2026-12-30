import type { PersonRef } from '../api/common';

/** Who added a record: "Added by Dana Reyes" (U9). */
export function AddedBy({ person }: { person: PersonRef }) {
  return <span className="added-by muted small">Added by {person.name}</span>;
}
