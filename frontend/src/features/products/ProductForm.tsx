import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { productsApi, UNITS, type Product, type ProductInput } from '../../api/products';
import { refreshAll } from '../../app/query-client';
import { useToast } from '../../app/toasts';
import { Button } from '../../components/Button';
import { AUTOFOCUS, Dialog, useRequestClose } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { emptyToNull, handleSaveError } from '../../lib/form-errors';
import { parsePrice, priceToType } from '../../lib/prices';
import { UNIT_LABEL } from './units';

const PRICE_MESSAGE = 'Enter a price such as 49.50, up to 10,000,000.00';

/** Named as the API names them, so its errors show under their fields. */
const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  unitPriceCents: z.string().transform((typed, context) => {
    const cents = parsePrice(typed);
    if (cents !== null) return cents;
    context.addIssue({ code: 'custom', message: PRICE_MESSAGE });
    return z.NEVER;
  }),
  unit: z.enum(UNITS),
  description: z.string().transform(emptyToNull),
});
type Values = z.input<typeof schema>;
type ProductFormState = ReturnType<typeof useForm<Values, unknown, ProductInput>>;

export function ProductForm({ record, onClose }: { record?: Product; onClose: () => void }) {
  const form = useForm<Values, unknown, ProductInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: record?.name ?? '',
      unitPriceCents: record ? priceToType(record.unitPriceCents) : '',
      unit: record?.unit ?? 'each',
      description: record?.description ?? '',
    },
  });
  return (
    <Dialog open onClose={onClose} title={record ? 'Edit product' : 'New product'} dirty={form.formState.isDirty}>
      <ProductFields form={form} record={record} onClose={onClose} />
    </Dialog>
  );
}

function ProductFields({ form, record, onClose }: { form: ProductFormState; record?: Product; onClose: () => void }) {
  const requestClose = useRequestClose();
  const client = useQueryClient();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = form;
  const { errors } = formState;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await (record ? productsApi.update(record.id, values) : productsApi.create(values));
      await refreshAll(client);
      toast(record ? 'Product saved' : 'Product added');
      onClose();
    } catch (error) {
      setFormError(handleSaveError(error, setError, Object.keys(values)));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="dialog-body">
      <div className="form-grid">
        <Field label="Name" error={errors.name?.message} className="span-2">
          <input className="input" autoComplete="off" {...register('name')} {...AUTOFOCUS} />
        </Field>
        <Field label="Unit price (USD)" error={errors.unitPriceCents?.message}>
          <input
            className="input num"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            {...register('unitPriceCents')}
          />
        </Field>
        <Field label="Unit" error={errors.unit?.message}>
          <select className="select" {...register('unit')}>
            {UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {UNIT_LABEL[unit]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description" optional error={errors.description?.message} className="span-2">
          <textarea className="textarea" rows={3} {...register('description')} />
        </Field>
      </div>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="dialog-actions">
        <Button onClick={requestClose}>Cancel</Button>
        <Button variant="primary" type="submit" disabled={formState.isSubmitting}>
          {record ? 'Save' : 'Add product'}
        </Button>
      </div>
    </form>
  );
}
