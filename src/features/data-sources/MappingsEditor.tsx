import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  type DataSourceDetailDto,
  EmptyState,
  FormAlert,
  SectionCard,
  ToneBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { type FieldError, useFieldArray, useForm } from 'react-hook-form';
import { useUpdateMappingsMutation } from '@/api/dataSourcesApi';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import {
  EDIT_MAPPINGS,
  emptyMapping,
  formFieldFor,
  MAPPING_FIELD_MAX,
  MAPPINGS_MAX,
  type MappingsForm,
  mappingsFormSchema,
  mappingsFormValues,
  toMappingDtos,
  TRANSFORM_LABELS,
  TRANSFORMS,
} from './dataSources';

export interface MappingsEditorProps {
  source: DataSourceDetailDto;
}

/**
 * The field mappings of one data source (DHE_CONSOLE_PLAN.md section 11, "Data"): a read-only table, and for Program
 * Administrators (the `EditMappings` action) an editable one. Save sends the whole list in its order with a reason.
 */
export function MappingsEditor({ source }: MappingsEditorProps) {
  const edit = source.actions.find((action) => action.action === EDIT_MAPPINGS);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string>();

  if (editing && edit?.allowed) {
    return (
      <MappingsFormCard
        source={source}
        onDone={(saved) => {
          setEditing(false);
          setNotice(saved ? 'Field mappings saved.' : undefined);
        }}
      />
    );
  }

  return (
    <SectionCard
      title="Field mappings"
      description="How each column of this source becomes a field in MyMassFuture, in the order they are read."
      headerActions={
        edit?.allowed ? (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() => {
              setNotice(undefined);
              setEditing(true);
            }}
          >
            <i className="bi bi-pencil me-1" aria-hidden="true" />
            Edit mappings
          </button>
        ) : undefined
      }
    >
      <FormAlert tone="success" message={notice} />
      {source.mappings.length === 0 ? (
        <EmptyState
          icon="bi-arrow-left-right"
          title="No field mappings"
          description="This source sends a fixed record layout, so it has no columns to map."
        />
      ) : (
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <caption className="visually-hidden">Field mappings of {source.name}</caption>
            <thead>
              <tr>
                <th scope="col" className="text-end">
                  Order
                </th>
                <th scope="col">Source field</th>
                <th scope="col">Target entity</th>
                <th scope="col">Target field</th>
                <th scope="col">Transform</th>
                <th scope="col">Required</th>
              </tr>
            </thead>
            <tbody>
              {source.mappings.map((mapping) => (
                <tr key={mapping.id ?? mapping.sourceField}>
                  <td className="text-end tabular-nums">{mapping.sortOrder}</td>
                  <td>
                    <code>{mapping.sourceField}</code>
                  </td>
                  <td>{mapping.targetEntity}</td>
                  <td>{mapping.targetField}</td>
                  <td>{TRANSFORM_LABELS[mapping.transform]}</td>
                  <td>{mapping.isRequired ? <ToneBadge tone="primary" label="Required" /> : <span className="text-secondary">Optional</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

const FORM_ID = 'field-mappings-form';

function MappingsFormCard({ source, onDone }: { source: DataSourceDetailDto; onDone: (saved: boolean) => void }) {
  const messageFor = useErrorMessage();
  const [save, saved] = useUpdateMappingsMutation();
  const [pending, setPending] = useState<MappingsForm | null>(null);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<MappingsForm>({
    resolver: zodResolver(mappingsFormSchema),
    defaultValues: mappingsFormValues(source.mappings),
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: 'mappings', keyName: 'key' });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    setPending(values);
  });

  const confirm = async (reason: string) => {
    if (!pending) return;
    const response = await save({ id: source.id, mappings: toMappingDtos(pending), reason });
    if (!('error' in response)) {
      setPending(null);
      onDone(true);
      return;
    }

    // Field errors belong on their boxes: close the panel so they show.
    const problem = response.error as ApiError;
    let placed = false;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const field = formFieldFor(key);
      if (field && messages[0]) {
        setError(field, { message: messages[0] });
        placed = true;
      }
    }
    if (placed || problem.fieldErrors.mappings) {
      setPending(null);
      setFormError(problem.fieldErrors.mappings?.[0] ?? messageFor(problem));
    }
  };

  const rowErrors = (index: number) => errors.mappings?.[index];
  const errorId = (index: number, field: string) => `mapping-${String(index)}-${field}-error`;
  const fieldError = (index: number, field: 'sourceField' | 'targetEntity' | 'targetField', error: FieldError | undefined) =>
    error?.message ? (
      <div id={errorId(index, field)} className="invalid-feedback d-block">
        {error.message}
      </div>
    ) : null;

  const textInput = (index: number, field: 'sourceField' | 'targetEntity' | 'targetField', label: string) => {
    const error = rowErrors(index)?.[field];
    return (
      <>
        <input
          className={`form-control form-control-sm ${error ? 'is-invalid' : ''}`}
          aria-label={`${label}, row ${String(index + 1)}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId(index, field) : undefined}
          maxLength={MAPPING_FIELD_MAX}
          autoComplete="off"
          spellCheck={false}
          {...register(`mappings.${index}.${field}`)}
        />
        {fieldError(index, field, error)}
      </>
    );
  };

  return (
    <SectionCard
      title="Field mappings"
      description="Change, add, remove or reorder the mappings. The order here is the order they are read. Save asks for a reason."
      footer={
        <div className="d-flex flex-wrap gap-2 justify-content-end">
          <button type="button" className="btn btn-outline-secondary" onClick={() => onDone(false)}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={!isDirty || saved.isLoading}>
            Save mappings
          </button>
        </div>
      }
    >
      <FormAlert message={formError ?? errors.mappings?.root?.message ?? errors.mappings?.message} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <div className="table-responsive">
          <table className="table table-sm align-top mb-3">
            <caption className="visually-hidden">Edit the field mappings of {source.name}</caption>
            <thead>
              <tr>
                <th scope="col" className="text-end">
                  Order
                </th>
                <th scope="col">Source field</th>
                <th scope="col">Target entity</th>
                <th scope="col">Target field</th>
                <th scope="col">Transform</th>
                <th scope="col">Required</th>
                <th scope="col">
                  <span className="visually-hidden">Move or remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((row, index) => {
                const label = row.sourceField || `row ${String(index + 1)}`;
                return (
                  <tr key={row.key}>
                    <td className="text-end tabular-nums pt-2">{index + 1}</td>
                    <td style={{ minWidth: '10rem' }}>{textInput(index, 'sourceField', 'Source field')}</td>
                    <td style={{ minWidth: '9rem' }}>{textInput(index, 'targetEntity', 'Target entity')}</td>
                    <td style={{ minWidth: '9rem' }}>{textInput(index, 'targetField', 'Target field')}</td>
                    <td style={{ minWidth: '9rem' }}>
                      <select
                        className="form-select form-select-sm"
                        aria-label={`Transform, row ${String(index + 1)}`}
                        {...register(`mappings.${index}.transform`)}
                      >
                        {TRANSFORMS.map((transform) => (
                          <option key={transform} value={transform}>
                            {TRANSFORM_LABELS[transform]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="pt-2">
                      <div className="form-check mb-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          aria-label={`Required, row ${String(index + 1)}`}
                          {...register(`mappings.${index}.isRequired`)}
                        />
                      </div>
                    </td>
                    <td className="text-nowrap">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary me-1"
                        aria-label={`Move ${label} up`}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <i className="bi bi-arrow-up" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary me-1"
                        aria-label={`Move ${label} down`}
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <i className="bi bi-arrow-down" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        aria-label={`Remove ${label}`}
                        onClick={() => remove(index)}
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          disabled={fields.length >= MAPPINGS_MAX}
          onClick={() => append(emptyMapping())}
        >
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add mapping
        </button>
      </form>

      {pending && (
        <ReasonOffcanvas
          title={`Save field mappings of ${source.name}`}
          confirmLabel="Save mappings"
          busy={saved.isLoading}
          error={saved.error ? messageFor(saved.error) : undefined}
          onConfirm={(reason) => void confirm(reason)}
          onClose={() => setPending(null)}
        >
          <p>
            {pending.mappings.length} {pending.mappings.length === 1 ? 'mapping is' : 'mappings are'} saved in this order. The
            reason is kept in the audit log with every change.
          </p>
        </ReasonOffcanvas>
      )}
    </SectionCard>
  );
}
