import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { handleSaveError } from '../lib/form-errors';
import { AuthPanel } from './AuthPanel';
import { nameSchema, type NameValues } from './name-schema';
import type { Session } from './session';

/** Asked once, the first time someone signs in, before anything else (U6). */
export function NamePage({ saveName, signOut }: Pick<Session, 'saveName' | 'signOut'>) {
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: '' },
  });

  const submit = handleSubmit(async ({ name }) => {
    setFormError(null);
    try {
      await saveName(name);
    } catch (e) {
      setFormError(handleSaveError(e, setError, ['name']));
    }
  });

  return (
    <AuthPanel title="What's your name?">
      <p className="muted">Your team sees it on the records you add.</p>
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field label="Name" error={formState.errors.name?.message}>
          <input className="input" autoComplete="name" {...register('name')} />
        </Field>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <Button variant="primary" type="submit" disabled={formState.isSubmitting}>
          Continue
        </Button>
      </form>
      <button type="button" className="btn-link auth-link" onClick={signOut}>
        Sign out
      </button>
    </AuthPanel>
  );
}
