import { zodResolver } from '@hookform/resolvers/zod';
import {
  AddressAutocompleteField,
  type ApiError,
  CheckboxField,
  type LatLngBounds,
  type LookedUpAddress,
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
import { Controller, type Resolver, useForm, useWatch } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { env } from '@/config/env';
import { useReferencePickListQuery, useReferenceRowsQuery, useSaveReferenceMutation } from '@/api/referenceApi';
import {
  type AddressAutofill,
  COORDINATE_DECIMALS,
  type OptionSource,
  type ReferenceField,
  type ReferenceFormValues,
  type ReferenceSetConfig,
  referenceSchema,
} from './referenceSets';

const FORM_ID = 'reference-item-form';
/** Massachusetts: address suggestions here come first (the colleges are all in the state). */
const ADDRESS_BIAS: LatLngBounds = { north: 42.89, south: 41.23, east: -69.92, west: -73.51 };

export interface ReferenceOffcanvasProps<T extends { id: string }> {
  config: ReferenceSetConfig<T>;
  /** Null to add a new item. */
  item: T | null;
  /** Form values a new item starts with, over the set's own (the college of a program added from its Institution page). */
  defaults?: Partial<ReferenceFormValues>;
  /** Called after a successful save, before the panel closes. */
  onSaved?: () => void;
  onClose: () => void;
}

/** Adds or changes one Reference Data item, with the reason the audit log keeps. */
export function ReferenceOffcanvas<T extends { id: string }>({ config, item, defaults, onSaved, onClose }: ReferenceOffcanvasProps<T>) {
  const messageFor = useErrorMessage();
  const isNew = item === null;
  const sources = new Set(config.fields.map((field) => field.source).filter(Boolean));
  const lookups = useLookupsQuery(undefined, { skip: !sources.has('institutions') });
  const interestAreas = useReferencePickListQuery('interest-areas', { skip: !sources.has('interestAreas') });
  const lookupCategories = useReferencePickListQuery('lookup-categories', { skip: !sources.has('lookupCategories') });
  const rows = useReferenceRowsQuery(config.set, { skip: !config.warning });
  const [save, saved] = useSaveReferenceMutation();
  const resolver = useMemo(() => zodResolver(referenceSchema(config.fields, config.check)) as Resolver<ReferenceFormValues>, [config]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ReferenceFormValues>({
    resolver,
    defaultValues: { ...config.toForm(item), ...(item === null ? defaults : undefined), reason: '' },
  });
  const values = useWatch({ control });
  const others = (rows.data?.items ?? []).filter((row) => row.id !== item?.id) as T[];
  const warning = config.warning && rows.data ? config.warning(values as ReferenceFormValues, others) : null;

  const optionsFor = (source: OptionSource) => {
    switch (source) {
      case 'institutions':
        return (lookups.data?.institutions ?? []).map((i) => ({ value: i.code, label: `${i.shortName} (${i.code})` }));
      case 'lookupCategories': {
        // Active lists only, by id; when editing, the value's own list stays listed so the disabled select shows it.
        const current = item ? config.toForm(item).lookupCategoryId : undefined;
        return (lookupCategories.data?.items ?? [])
          .filter((c) => c.isActive !== false || c.id === current)
          .map((c) => ({ value: c.id, label: c.name }));
      }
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
      onSaved?.();
      onClose();
      return;
    }
    // The API keys field errors by the item's property ("item.code" or "code"); show each on its field.
    const fieldNames = new Set(config.fields.map((field) => field.name));
    for (const [key, messages] of Object.entries((response.error as ApiError).fieldErrors)) {
      const raw = key.replace(/^item\./i, '');
      const name = raw.charAt(0).toLowerCase() + raw.slice(1);
      const target = fieldNames.has(name) ? name : fieldNames.has(`${name}Date`) ? `${name}Date` : null;
      if (target && messages[0]) setError(target, { message: messages[0] });
    }
  });

  /** Fills the fields a chosen address maps to; a part Google did not return leaves its field as it was. */
  const fillAddress = (autofill: AddressAutofill, address: LookedUpAddress) => {
    const parts: [string | undefined, string][] = [
      [autofill.line2, address.line2],
      [autofill.city, address.city],
      [autofill.state, address.state],
      [autofill.postalCode, address.postalCode],
      [autofill.latitude, address.latitude === null ? '' : address.latitude.toFixed(COORDINATE_DECIMALS)],
      [autofill.longitude, address.longitude === null ? '' : address.longitude.toFixed(COORDINATE_DECIMALS)],
    ];
    for (const [name, value] of parts) {
      if (name && value) setValue(name, value, { shouldDirty: true, shouldValidate: true });
    }
  };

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
      case 'address':
        return (
          <Controller
            control={control}
            name={field.name}
            render={({ field: input }) => (
              <AddressAutocompleteField
                {...common}
                // The "choose it from the list" hint only applies when address lookup is on.
                hint={env.googleMapsApiKey ? hint : undefined}
                ref={input.ref}
                name={input.name}
                value={typeof input.value === 'string' ? input.value : ''}
                onChange={input.onChange}
                onBlur={input.onBlur}
                onAddressSelected={(address) => fillAddress(field.autofill ?? {}, address)}
                apiKey={env.googleMapsApiKey}
                bounds={ADDRESS_BIAS}
                maxLength={field.maxLength}
                readOnly={locked}
              />
            )}
          />
        );
      case 'time':
        return <TextField {...common} inputMode="numeric" placeholder="HH:mm" maxLength={5} {...register(field.name)} />;
      case 'number':
        // Phone decimal keypads have no minus key, so a field that takes negative numbers uses the full keyboard.
        return (
          <TextField
            {...common}
            inputMode={field.min !== undefined && field.min < 0 ? 'text' : 'decimal'}
            autoComplete="off"
            readOnly={locked}
            {...register(field.name)}
          />
        );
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
      <div aria-live="polite">{warning && <p className="alert alert-warning">{warning}</p>}</div>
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
