import { downloadImportTemplate, importUrls, type SpreadsheetImportResult, uploadSpreadsheet } from '@/api/importApi';
import { SpreadsheetImportOffcanvas } from '@/components/SpreadsheetImportOffcanvas';

export interface ImportStudentsOffcanvasProps {
  onImported: () => void;
  onClose: () => void;
}

const { upload, template } = importUrls.students;
const uploadStudents = (file: File) => uploadSpreadsheet<SpreadsheetImportResult>(upload, file);
const downloadTemplate = () => downloadImportTemplate(template, 'students-import-template.xlsx');

/** Adds students and updates unlinked ones from a spreadsheet, matched by SASID. */
export function ImportStudentsOffcanvas({ onImported, onClose }: ImportStudentsOffcanvasProps) {
  return (
    <SpreadsheetImportOffcanvas
      title="Import Students"
      instructions={
        <>
          Download the template and fill one row per student. Rows are matched by SASID: a new SASID adds a student, a SASID
          with no link yet updates the record, and an empty cell keeps the current value. A new student needs first name, last
          name, date of birth (2009-05-14), high school code (the DESE code), graduation year, address line 1, city, state and
          postal code. Students who are already linked are left out.
        </>
      }
      hint=".xlsx or .csv, up to 5 MB and 5,000 rows."
      upload={uploadStudents}
      summary={(result) =>
        `${String(result.created)} added, ${String(result.updated)} updated, ${String(result.skipped.length)} left out.`
      }
      downloadTemplate={downloadTemplate}
      onImported={onImported}
      onClose={onClose}
    />
  );
}
