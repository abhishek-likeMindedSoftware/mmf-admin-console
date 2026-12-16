import { downloadImportTemplate, importUrls, type SpreadsheetImportResult, uploadSpreadsheet } from '@/api/importApi';
import { SpreadsheetImportOffcanvas } from '@/components/SpreadsheetImportOffcanvas';

export interface ImportInstitutionsOffcanvasProps {
  onImported: () => void;
  onClose: () => void;
}

const { upload, template } = importUrls.institutions;
const uploadInstitutions = (file: File) => uploadSpreadsheet<SpreadsheetImportResult>(upload, file);
const downloadTemplate = () => downloadImportTemplate(template, 'colleges-import-template.xlsx');

/** Adds colleges and updates existing ones from a spreadsheet, matched by code. */
export function ImportInstitutionsOffcanvas({ onImported, onClose }: ImportInstitutionsOffcanvasProps) {
  return (
    <SpreadsheetImportOffcanvas
      title="Import Colleges"
      instructions={
        <>
          Download the template and fill one row per college. Rows are matched by code: a new code adds a college and an
          existing code updates it. An empty cell keeps the current value. A new college needs name, short name, segment
          (Community college, State university or UMass), region (Western, Central, Northeast, Metro Boston or Southeast),
          address line 1, city, state, postal code, latitude and longitude. Housing available, Is participating and Is active
          take Yes or No.
        </>
      }
      hint=".xlsx or .csv, up to 5 MB and 500 rows."
      upload={uploadInstitutions}
      summary={(result) =>
        `${String(result.created)} added, ${String(result.updated)} updated, ${String(result.skipped.length)} left out.`
      }
      downloadTemplate={downloadTemplate}
      onImported={onImported}
      onClose={onClose}
    />
  );
}
