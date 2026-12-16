import { type ApiError, EditOffcanvas, FormAlert, TextField, useErrorMessage } from '@mmf/shared';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { SkippedList } from '@/components/SkippedList';
import type { SkippedItem } from '@/api/importApi';

export interface SpreadsheetImportOffcanvasProps<T extends { skipped: SkippedItem[] }> {
  title: string;
  /** What the first row must hold and how rows are matched. */
  instructions: ReactNode;
  hint: string;
  upload: (file: File) => Promise<T>;
  /** One sentence about the result, such as "2 added, 3 updated, 1 left out." */
  summary: (result: T) => string;
  /** When set, a "Download Template" button offers an empty workbook with the column headings. */
  downloadTemplate?: () => Promise<void>;
  onImported: () => void;
  onClose: () => void;
}

/** The one panel every spreadsheet import uses: choose a file, import it, read what was left out and why. */
export function SpreadsheetImportOffcanvas<T extends { skipped: SkippedItem[] }>({
  title,
  instructions,
  hint,
  upload,
  summary,
  downloadTemplate,
  onImported,
  onClose,
}: SpreadsheetImportOffcanvasProps<T>) {
  const formId = useId();
  const messageFor = useErrorMessage();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [result, setResult] = useState<T | null>(null);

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
      setResult(await upload(file));
      onImported();
    } catch (failure) {
      const error = failure as ApiError;
      setProblem(error.fieldErrors.file?.[0] ?? messageFor(error));
    } finally {
      setBusy(false);
    }
  };

  const getTemplate = async () => {
    if (!downloadTemplate) return;
    setProblem(undefined);
    try {
      await downloadTemplate();
    } catch (failure) {
      setProblem(messageFor(failure as ApiError));
    }
  };

  return (
    <EditOffcanvas
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            {result ? 'Close' : 'Cancel'}
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy} aria-busy={busy}>
            Import
          </button>
        </>
      }
    >
      <p className="text-secondary">{instructions}</p>
      {downloadTemplate && (
        <p>
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => void getTemplate()}>
            <i className="bi bi-download me-1" aria-hidden="true" />
            Download Template
          </button>
        </p>
      )}
      <FormAlert message={problem} />
      <div aria-live="polite">
        {result && (
          <div className="alert alert-info">
            {summary(result)}
            <SkippedList items={result.skipped} />
          </div>
        )}
      </div>
      <form id={formId} noValidate onSubmit={(event) => void submit(event)}>
        <TextField
          label="Spreadsheet"
          type="file"
          accept=".xlsx,.csv"
          hint={hint}
          onChange={(event) => setFile((event.target as HTMLInputElement).files?.[0] ?? null)}
        />
      </form>
    </EditOffcanvas>
  );
}
