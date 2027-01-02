import { useEffect } from 'react';
import { AlertDialog } from 'radix-ui';

/** Asks before a form's changes are lost. */
export function DiscardChanges({
  open,
  onKeep,
  onDiscard,
}: {
  open: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(o) => !o && onKeep()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="dialog-backdrop" />
        <AlertDialog.Content className="dialog narrow">
          <AlertDialog.Title className="dialog-title">Discard your changes?</AlertDialog.Title>
          <AlertDialog.Description>What you typed in this form will be lost.</AlertDialog.Description>
          <div className="dialog-actions">
            <AlertDialog.Cancel className="btn btn-outline">Keep editing</AlertDialog.Cancel>
            <AlertDialog.Action
              className="btn btn-danger"
              onClick={(e) => {
                // Otherwise the dialog also reports that it closed, which means "Keep editing" here.
                e.preventDefault();
                onDiscard();
              }}
            >
              Discard
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** While `active`, refreshing or closing the page shows the browser's own warning. */
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}
