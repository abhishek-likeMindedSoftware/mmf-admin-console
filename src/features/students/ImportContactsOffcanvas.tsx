import { importContacts } from '@/api/invitationsApi';
import { SpreadsheetImportOffcanvas } from '@/components/SpreadsheetImportOffcanvas';

export interface ImportContactsOffcanvasProps {
  onImported: () => void;
  onClose: () => void;
}

/** Loads email and phone by SASID from a spreadsheet, for students who are not linked yet. */
export function ImportContactsOffcanvas({ onImported, onClose }: ImportContactsOffcanvasProps) {
  return (
    <SpreadsheetImportOffcanvas
      title="Import Contacts"
      instructions="The first row holds the column headings: SASID, Email and Phone. Rows are matched by SASID. An empty cell keeps the current value."
      hint=".xlsx or .csv, up to 5 MB and 5,000 rows."
      upload={importContacts}
      summary={(result) => `${String(result.updated)} updated, ${String(result.skipped.length)} left out.`}
      onImported={onImported}
      onClose={onClose}
    />
  );
}
