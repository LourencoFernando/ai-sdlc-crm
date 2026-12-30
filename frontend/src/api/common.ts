/** What any kind of record can carry, whichever area it belongs to. */

export interface Ref {
  id: number;
  name: string;
}

/** Someone on the team, by name. */
export interface PersonRef {
  id: string;
  name: string;
}

/** Who added a record and who last changed it (U8). */
export interface Credited {
  addedBy: PersonRef;
  updatedBy: PersonRef;
}
