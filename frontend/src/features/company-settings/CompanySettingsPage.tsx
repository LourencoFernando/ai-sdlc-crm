import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker } from 'react-router';
import { ApiError } from '../../api/client';
import { companySettings, companySettingsKey, type CompanySettings } from '../../api/company-settings';
import { useToast } from '../../app/toasts';
import { Button } from '../../components/Button';
import { DiscardChanges, useLeaveWarning } from '../../components/DiscardChanges';
import { Field } from '../../components/Field';
import { PageHead } from '../../components/PageHead';
import { PanelSkeleton } from '../../components/Skeleton';
import { handleSaveError } from '../../lib/form-errors';
import { formatDateTime } from '../../lib/format';
import {
  SETTINGS_FIELDS,
  settingsSchema,
  toChanges,
  toText,
  type SettingsField,
  type SettingsText,
} from './settings-form';
import './company-settings.css';

type Form = UseFormReturn<SettingsText>;

/** The business's own details, for the documents to come (K1–K8). */
export function CompanySettingsPage() {
  const { data: settings } = useQuery({ queryKey: companySettingsKey, queryFn: companySettings.get });
  return settings ? <SettingsForm settings={settings} /> : <Loading />;
}

function SettingsForm({ settings }: { settings: CompanySettings }) {
  const form = useForm<SettingsText>({ resolver: zodResolver(settingsSchema), defaultValues: toText(settings) });
  const { isDirty, isSubmitting } = form.formState;
  const { submit, error } = useSave(form);
  useNewerSettings(form, settings);

  return (
    <form className="page stack" onSubmit={submit} noValidate>
      <PageHead
        title="Settings"
        sub={<LastChanged settings={settings} />}
        actions={
          <Button variant="primary" type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save'}
          </Button>
        }
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="settings-columns">
        <Panel title="Company">
          <CompanyFields form={form} />
        </Panel>
        <div className="stack">
          <Panel title="Tax">
            <TaxFields form={form} />
          </Panel>
          <Panel title="Quotes and invoices">
            <DocumentFields form={form} />
          </Panel>
        </div>
      </div>
      <AskBeforeLeaving hasChanges={isDirty} />
    </form>
  );
}

function useSave(form: Form) {
  const client = useQueryClient();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  const submit = form.handleSubmit(async (text) => {
    setError(null);
    try {
      const saved = await companySettings.save(toChanges(text, form.formState.dirtyFields));
      // An answer still on its way could be from before this save.
      await client.cancelQueries({ queryKey: companySettingsKey });
      form.reset(toText(saved));
      client.setQueryData(companySettingsKey, saved);
      toast('Settings saved');
    } catch (e) {
      setError(handleSaveError(e, form.setError, [...SETTINGS_FIELDS]));
      const firstWrong = e instanceof ApiError && SETTINGS_FIELDS.find((field) => field in e.fields);
      if (firstWrong) form.setFocus(firstWrong);
    }
  });
  return { submit, error };
}

/** When newer settings arrive, shows them in every field the person hasn't changed (K7). */
function useNewerSettings(form: Form, settings: CompanySettings) {
  const shown = useRef(settings);
  useEffect(() => {
    if (shown.current === settings) return;
    shown.current = settings;
    const typed = form.getValues();
    const changed = SETTINGS_FIELDS.filter((field) => form.getFieldState(field).isDirty);
    form.reset(toText(settings), { keepErrors: true, keepIsSubmitted: true });
    for (const field of changed) form.setValue(field, typed[field], { shouldDirty: true });
  }, [form, settings]);
}

function LastChanged({ settings: { updatedBy, updatedAt } }: { settings: CompanySettings }) {
  if (!updatedBy || !updatedAt) return 'Nobody has saved the settings yet.';
  return `Last changed by ${updatedBy.name} on ${formatDateTime(new Date(updatedAt))}`;
}

/** Going to another page with unsaved changes asks first (K8). */
function AskBeforeLeaving({ hasChanges }: { hasChanges: boolean }) {
  useLeaveWarning(hasChanges);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => hasChanges && currentLocation.pathname !== nextLocation.pathname,
  );
  return (
    <DiscardChanges
      open={blocker.state === 'blocked'}
      onKeep={() => blocker.reset?.()}
      onDiscard={() => blocker.proceed?.()}
    />
  );
}

function CompanyFields({ form }: { form: Form }) {
  const { register, formState } = form;
  const { errors, isSubmitting: readOnly } = formState;
  return (
    <>
      <Field label="Company name" error={errors.companyName?.message}>
        <input className="input" readOnly={readOnly} {...register('companyName')} />
      </Field>
      <Field label="Address" optional error={errors.address?.message}>
        <textarea className="textarea" rows={4} readOnly={readOnly} {...register('address')} />
      </Field>
      <Field label="Email" optional error={errors.email?.message}>
        <input className="input" type="email" readOnly={readOnly} {...register('email')} />
      </Field>
      <Field label="Phone" optional error={errors.phone?.message}>
        <input className="input" type="tel" readOnly={readOnly} {...register('phone')} />
      </Field>
    </>
  );
}

function TaxFields({ form }: { form: Form }) {
  const { register, formState } = form;
  return (
    <>
      <Field label="Tax label" optional error={formState.errors.taxLabel?.message}>
        <input
          className="input"
          placeholder="Sales tax or VAT"
          readOnly={formState.isSubmitting}
          {...register('taxLabel')}
        />
      </Field>
      <NumberField form={form} name="taxRate" label="Tax rate" unit="%" keypad="decimal" />
    </>
  );
}

function DocumentFields({ form }: { form: Form }) {
  const { register, formState } = form;
  const { errors, isSubmitting: readOnly } = formState;
  return (
    <>
      <NumberField form={form} name="paymentTermsDays" label="Payment terms" unit="days" keypad="numeric" />
      <Field label="Quote prefix" optional error={errors.quotePrefix?.message}>
        <input className="input" placeholder="QT-" readOnly={readOnly} {...register('quotePrefix')} />
      </Field>
      <Field label="Invoice prefix" optional error={errors.invoicePrefix?.message}>
        <input className="input" placeholder="INV-" readOnly={readOnly} {...register('invoicePrefix')} />
      </Field>
    </>
  );
}

/** A text field, because a browser's number field gives an empty value for a typo, which would clear the setting. */
function NumberField({
  form: { register, formState },
  name,
  label,
  unit,
  keypad,
}: {
  form: Form;
  name: SettingsField;
  label: string;
  unit: string;
  keypad: 'decimal' | 'numeric';
}) {
  const unitId = `${name}-unit`;
  return (
    <Field label={label} optional error={formState.errors[name]?.message}>
      {({ 'aria-describedby': errorId, ...props }) => (
        <span className="with-unit">
          <input
            className="input num"
            inputMode={keypad}
            readOnly={formState.isSubmitting}
            aria-describedby={[unitId, errorId].filter(Boolean).join(' ')}
            {...props}
            {...register(name)}
          />
          <span className="muted" id={unitId}>
            {unit}
          </span>
        </span>
      )}
    </Field>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel stack" aria-label={title}>
      <h2 className="panel-title">{title}</h2>
      {children}
    </section>
  );
}

function Loading() {
  return (
    <div className="page stack">
      <PageHead title="Settings" />
      <div className="settings-columns">
        <PanelSkeleton rows={8} />
        <div className="stack">
          <PanelSkeleton rows={4} />
          <PanelSkeleton rows={6} />
        </div>
      </div>
    </div>
  );
}
