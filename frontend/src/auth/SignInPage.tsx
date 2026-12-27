import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { auth, type SignInResult } from './auth-client';
import { AuthPanel } from './AuthPanel';

const MESSAGES: Record<Exclude<SignInResult, 'signed-in'>, string> = {
  mismatch: "That email and password don't match.",
  unreachable: "Can't reach the sign-in service. Check your internet connection.",
  'too-many': 'Too many attempts. Wait a few minutes, then try again.',
};

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

/** Shown in place of every page while signed out (U1–U3). The gate shows the page once someone signs in. */
export function SignInPage() {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setError(null);
    const result = await auth.signIn(email, password);
    if (result !== 'signed-in') setError(MESSAGES[result]);
  });

  return (
    <AuthPanel title="Sign in">
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field label="Email" error={formState.errors.email?.message}>
          <input className="input" type="email" autoComplete="username" {...register('email')} />
        </Field>
        <Field label="Password" error={formState.errors.password?.message}>
          <input className="input" type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <Button variant="primary" type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthPanel>
  );
}
