import { type ApiError, EditOffcanvas, FormAlert, TextField, useErrorMessage } from '@mmf/shared';
import { type FormEvent, useState } from 'react';
import { importContacts, type ImportContactsResult } from '@/api/invitationsApi';
import { SkippedList } from './SkippedList';

const FORM_ID = 'contact-import-form';

export interface ImportContactsOffcanvasProps {
  onImported: () => void;
  onClose: () => void;
}

/** Loads email and phone by SASID from a spreadsheet, for students who are not linked yet. */
export function ImportContactsOffcanvas({ onImported, onClose }: ImportContactsOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [result, setResult] = useState<ImportContactsResult | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setProblem('Choose a file.');
      return;
    }
    setBusy(true);
    setProblem(undefined);
    setResult(null);
    try {
      setResult(await importContacts(file));
      onImported();
    } catch (failure) {
      const error = failure as ApiError;
      setProblem(error.fieldErrors.file?.[0] ?? messageFor(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditOffcanvas
      open
      title="Import Contacts"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            {result ? 'Close' : 'Cancel'}
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
            Import
          </button>
        </>
      }
    >
      <p className="text-secondary">
        The first row holds the column headings: SASID, Email and Phone. Rows are matched by SASID. An empty cell keeps
        the current value.
      </p>
      <FormAlert message={problem} />
      <div aria-live="polite">
        {result && (
          <div className="alert alert-info">
            {result.updated} updated, {result.skipped.length} left out.
            <SkippedList items={result.skipped} />
          </div>
        )}
      </div>
      <form id={FORM_ID} noValidate onSubmit={(event) => void submit(event)}>
        <TextField
          label="Spreadsheet"
          type="file"
          accept=".xlsx,.csv"
          hint=".xlsx or .csv, up to 5 MB and 5,000 rows."
          onChange={(event) => setFile((event.target as HTMLInputElement).files?.[0] ?? null)}
        />
      </form>
    </EditOffcanvas>
  );
}
