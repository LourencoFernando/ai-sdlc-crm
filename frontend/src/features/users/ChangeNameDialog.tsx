import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '../../app/toasts';
import { nameSchema, type NameValues } from '../../auth/name-schema';
import { useSession } from '../../auth/session';
import { Button } from '../../components/Button';
import { AUTOFOCUS, Dialog, useRequestClose } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { handleSaveError } from '../../lib/form-errors';

export function ChangeNameDialog({ onClose }: { onClose: () => void }) {
  const { person } = useSession();
  const form = useForm<NameValues>({ resolver: zodResolver(nameSchema), defaultValues: { name: person.name } });
  return (
    <Dialog open onClose={onClose} title="Change name" size="narrow" dirty={form.formState.isDirty}>
      <NameFields form={form} onClose={onClose} />
    </Dialog>
  );
}

function NameFields({ form, onClose }: { form: UseFormReturn<NameValues>; onClose: () => void }) {
  const { saveName } = useSession();
  const requestClose = useRequestClose();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = form;

  const submit = handleSubmit(async ({ name }) => {
    setFormError(null);
    try {
      await saveName(name);
      toast('Name saved');
      onClose();
    } catch (e) {
      setFormError(handleSaveError(e, setError, ['name']));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="dialog-body">
      <Field label="Name" error={formState.errors.name?.message}>
        <input className="input" autoComplete="name" {...AUTOFOCUS} {...register('name')} />
      </Field>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="dialog-actions">
        <Button onClick={requestClose}>Cancel</Button>
        <Button variant="primary" type="submit" disabled={formState.isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}
