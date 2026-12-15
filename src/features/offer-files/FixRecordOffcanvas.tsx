import { zodResolver } from '@hookform/resolvers/zod';
import {
  EditOffcanvas,
  FormAlert,
  type OfferFileRecordDto,
  StatusBadge,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useFixOfferFileRecordMutation } from '@/api/offerFilesApi';
import {
  FIX_VALUE_MAX,
  type FixRecordForm,
  fixFormValues,
  fixRecordSchema,
  isMoneyColumn,
  OFFER_FILE_COLUMN_LABELS,
  OFFER_FILE_COLUMNS,
} from './offerFileLayout';

const FORM_ID = 'fix-record-form';

export interface FixRecordOffcanvasProps {
  offerFileId: string;
  record: OfferFileRecordDto;
  onClose: () => void;
}

/**
 * Corrects one row in error. The API checks the row again on save: a row that now passes becomes Fixed and the panel
 * closes; a row that still fails stays open with the new reasons.
 */
export function FixRecordOffcanvas({ offerFileId, record, onClose }: FixRecordOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [fix, fixed] = useFixOfferFileRecordMutation();
  const [current, setCurrent] = useState(record);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FixRecordForm>({ resolver: zodResolver(fixRecordSchema), defaultValues: fixFormValues(record.rawData) });

  const onSubmit = async (values: FixRecordForm) => {
    const response = await fix({ id: record.id, offerFileId, body: { rawData: values } });
    if (!('data' in response) || !response.data) return;
    const saved = response.data;
    if (saved.status === 'Fixed' || saved.status === 'Valid') onClose();
    else setCurrent(saved);
  };

  return (
    <EditOffcanvas
      open
      title={`Fix row ${String(record.rowNumber)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={fixed.isLoading}
            aria-busy={fixed.isLoading}
          >
            Save and check
          </button>
        </>
      }
    >
      <div className="d-flex align-items-center gap-2 mb-2">
        <StatusBadge status={current.status} />
        {current.studentName && <span>{current.studentName}</span>}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {current.errorMessages.length > 0 && (
          <div className="alert alert-danger">
            <p className="fw-semibold mb-1">What needs fixing</p>
            <ul className="mb-0">
              {current.errorMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <FormAlert message={fixed.error ? messageFor(fixed.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        {OFFER_FILE_COLUMNS.map((column) => (
          <TextField
            key={column}
            label={OFFER_FILE_COLUMN_LABELS[column]}
            inputMode={isMoneyColumn(column) ? 'numeric' : undefined}
            hint={isMoneyColumn(column) ? 'Whole dollars, a sample figure.' : undefined}
            maxLength={FIX_VALUE_MAX}
            error={errors[column]?.message}
            {...register(column)}
          />
        ))}
      </form>
    </EditOffcanvas>
  );
}
