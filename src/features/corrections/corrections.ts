import type { CorrectionDto, CorrectionField } from '@mmf/shared';
import type { GridFilter, GridState, GridView } from '@/components/grid';

/** The field labels the API sends as `fieldLabel`, for the grid's Field filter values. */
export const CORRECTION_FIELD_LABELS: Record<CorrectionField, string> = {
  FirstName: 'Legal first name',
  MiddleName: 'Middle name',
  LastName: 'Legal last name',
  DateOfBirth: 'Date of birth',
  HighSchool: 'High school',
  GraduationYear: 'Graduation year',
  Address: 'Address',
};

/** The label for a field value from the API, or the value itself when it is new to the console. */
export const correctionFieldLabel = (value: string) =>
  Object.hasOwn(CORRECTION_FIELD_LABELS, value) ? CORRECTION_FIELD_LABELS[value as CorrectionField] : value;

const OPEN: GridFilter = { field: 'status', op: 'in', values: ['Submitted', 'InReview'] };

/** The page opens on every request, so approved and rejected ones stay visible after review. */
export const CORRECTIONS_DEFAULT: Partial<GridState> = { filters: [] };

/** System views: All, Open, Approved and Rejected. */
export const correctionViews: GridView[] = [
  { key: 'all', label: 'All', state: CORRECTIONS_DEFAULT },
  { key: 'open', label: 'Open', state: { filters: [OPEN] } },
  { key: 'approved', label: 'Approved', state: { filters: [{ field: 'status', op: 'in', values: ['Approved'] }] } },
  { key: 'rejected', label: 'Rejected', state: { filters: [{ field: 'status', op: 'in', values: ['Rejected'] }] } },
];

export const isOpenCorrection = (correction: Pick<CorrectionDto, 'status'>) =>
  correction.status === 'Submitted' || correction.status === 'InReview';
