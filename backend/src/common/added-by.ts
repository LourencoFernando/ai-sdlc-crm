/** Who added a record and who last changed it, by name (U8, U9). */
export const peopleInclude = {
  addedBy: { select: { id: true, name: true } },
  updatedBy: { select: { id: true, name: true } },
} as const;

/** The raw ids, left out of responses because `addedBy` and `updatedBy` carry them. */
export const peopleIds = { addedById: true, updatedById: true } as const;

/** What a new record saves about the person adding it, who is also the last to change it. */
export const addedNow = (person: { id: string }) => ({ addedById: person.id, updatedById: person.id });
