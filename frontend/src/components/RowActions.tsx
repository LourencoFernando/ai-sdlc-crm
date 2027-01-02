import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react';
import { IconButton } from './IconButton';
import type { RemoveAction } from './remove-action';

export function RowActions({ name, onEdit, ...remove }: { name: string; onEdit: () => void } & RemoveAction) {
  return (
    <div className="row-actions">
      <IconButton label={`Edit ${name}`} onClick={onEdit}>
        <Pencil aria-hidden="true" />
      </IconButton>
      {'onDelete' in remove ? (
        <IconButton label={`Delete ${name}`} danger onClick={remove.onDelete}>
          <Trash2 aria-hidden="true" />
        </IconButton>
      ) : (
        <IconButton label={`${remove.archived ? 'Restore' : 'Archive'} ${name}`} onClick={remove.onArchive}>
          {remove.archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
        </IconButton>
      )}
    </div>
  );
}
