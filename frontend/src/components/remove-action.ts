/** How a record leaves the lists: deleted for good, or archived and restored (T4, R4). */
export type RemoveAction = { onDelete: () => void } | { archived: boolean; onArchive: () => void };
