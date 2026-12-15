import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  DateField,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  SelectField,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useMemo } from 'react';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useReferencePickListQuery, useSaveReferenceMutation } from '@/api/referenceApi';
import {
  type OptionSource,
  type ReferenceField,
  type ReferenceFormValues,
  type ReferenceSetConfig,
  referenceSchema,
} from './referenceSets';

const FORM_ID = 'reference-item-form';

export interface ReferenceOffcanvasProps<T extends { id: string }> {
  config: ReferenceSetConfig<T>;
  /** Null to add a new item. */
  item: T | null;
  onClose: () => void;
}

/** Adds or changes one Reference Data item, with the reason the audit log keeps. */
export function ReferenceOffcanvas<T extends { id: string }>({ config, item, onClose }: ReferenceOffcanvasProps<T>) {
  const messageFor = useErrorMessage();
  const isNew = item === null;
  const sources = new Set(config.fields.map((field) => field.source).filter(Boolean));
  const lookups = useLookupsQuery(undefined, { skip: !sources.has('institutions') && !sources.has('lookupCategories') });
  const interestAreas = useReferencePickListQuery('interest-areas', { skip: !sources.has('interestAreas') });
  const [save, saved] = useSaveReferenceMutation();
  const resolver = useMemo(() => zodResolver(referenceSchema(config.fields, config.check)), [config]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReferenceFormValues>({ resolver, defaultValues: { ...config.toForm(item), reason: '' } });

  const optionsFor = (source: OptionSource) => {
    switch (source) {
      case 'institutions':
        return (lookups.data?.institutions ?? []).map((i) => ({ value: i.code, label: `${i.shortName} (${i.code})` }));
      case 'lookupCategories':
        return (lookups.data?.choiceCategories ?? []).map((c) => ({ value: c.code, label: c.name }));
      case 'interestAreas':
        return (interestAreas.data?.items ?? []).map((a) => ({ value: a.code, label: a.name }));
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    const response = await save({
      set: config.set,
      id: item?.id ?? null,
      body: { item: config.toItem(values), reason: String(values.reason).trim() },
    });
    if (!('error' in response)) {
      onClose();
      return;
    }
    // The API keys field errors by the item's property ("item.code" or "code"); show each on its field.
    const fieldNames = new Set(config.fields.map((field) => field.name));
    for (const [key, messages] of Object.entries((response.error as ApiError).fieldErrors)) {
      const raw = key.replace(/^item\./i, '');
      const name = raw.charAt(0).toLowerCase() + raw.slice(1);
      const target = fieldNames.has(name) ? name : fieldNames.has(`${name}Date`) ? `${name}Date` : null;
      if (target && messages[0]) setError(target as FieldPath<ReferenceFormValues>, { message: messages[0] });
    }
  });

  const errorOf = (name: string) => {
    const message = errors[name]?.message;
    return typeof message === 'string' ? message : undefined;
  };

  const renderField = (field: ReferenceField) => {
    const locked = !isNew && field.lockedOnEdit === true;
    const hint = locked ? 'This cannot change once it is created.' : field.hint;
    const common = { label: field.label, hint, error: errorOf(field.name) };
    switch (field.kind) {
      case 'checkbox':
        return <CheckboxField label={field.label} hint={field.hint} {...register(field.name)} />;
      case 'textarea':
        return <TextAreaField {...common} rows={4} maxLength={field.maxLength} {...register(field.name)} />;
      case 'select':
        return (
          <SelectField
            {...common}
            disabled={locked}
            placeholder={`Choose ${field.label.toLowerCase()}`}
            options={field.options ?? (field.source ? optionsFor(field.source) : [])}
            {...register(field.name)}
          />
        );
      case 'date':
        return (
          <Controller
            control={control}
            name={field.name}
            render={({ field: input }) => (
              <DateField
                {...common}
                value={typeof input.value === 'string' ? input.value : ''}
                onChange={input.onChange}
                pickerLabel={`Choose ${field.label.toLowerCase()}`}
              />
            )}
          />
        );
      case 'time':
        return <TextField {...common} inputMode="numeric" placeholder="HH:mm" maxLength={5} {...register(field.name)} />;
      case 'number':
        return <TextField {...common} inputMode="decimal" readOnly={locked} {...register(field.name)} />;
      case 'text':
        return <TextField {...common} autoComplete="off" readOnly={locked} maxLength={field.maxLength} {...register(field.name)} />;
    }
  };

  return (
    <EditOffcanvas
      open
      title={item ? `Edit ${config.name(item)}` : `Add ${config.singular}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={saved.isLoading} aria-busy={saved.isLoading}>
            Save
          </button>
        </>
      }
    >
      <FormAlert message={saved.error ? messageFor(saved.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <div className="row gx-3">
          {config.fields.map((field) => (
            <div key={field.name} className={field.half ? 'col-sm-6' : 'col-12'}>
              {renderField(field)}
            </div>
          ))}
        </div>
        <ReasonField error={errorOf('reason')} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
