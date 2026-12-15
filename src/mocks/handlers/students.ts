import { http } from 'msw';
import type { StudentRowDto } from '@mmf/shared';
import { type MockStudentRow, studentRowFixtures } from '../fixtures/studentRows';
import { gridExport, gridPage, gridValues, type MockGridDef } from '../grid';
import { api, ok, requirePermission, simulateNetwork } from '../http';
import type { MockUser } from '../fixtures/staff';
import { auditWriter } from '../audit';
import { saveDb } from '../db';

const rows = studentRowFixtures();

/** The Students grid (plan 8.1 and C4): the same fields, sort and search as the API's grid source. */
export const studentGrid: MockGridDef<MockStudentRow> = {
  name: 'students',
  key: (row) => row.id,
  columns: {
    lastName: { get: (row) => row.lastName, type: 'text' },
    firstName: { get: (row) => row.firstName, type: 'text' },
    preferredName: { get: (row) => row.preferredName, type: 'text' },
    sasidLast4: { get: (row) => row.sasidLast4, type: 'text' },
    highSchool: { get: (row) => row.highSchool, type: 'text' },
    district: { get: (row) => row.district, type: 'text' },
    classYear: { get: (row) => row.classYear, type: 'number' },
    linkStatus: { get: (row) => row.linkStatus, type: 'enum' },
    offerCount: { get: (row) => row.offerCount, type: 'number' },
    'claim.status': { get: (row) => row.claim?.status ?? null, type: 'enum' },
    'claim.claimNumber': { get: (row) => row.claim?.claimNumber ?? null, type: 'text' },
    lastActivityAt: { get: (row) => row.lastActivityAt, type: 'date' },
  },
  searchFields: ['lastName', 'firstName', 'preferredName', 'sasidLast4', 'claim.claimNumber'],
  defaultSort: [
    { field: 'lastName', desc: false },
    { field: 'firstName', desc: false },
  ],
};

const EXPORT_HEADERS: Record<string, string> = {
  lastName: 'Last name',
  firstName: 'First name',
  preferredName: 'Preferred name',
  sasidLast4: 'SASID last 4',
  highSchool: 'High school',
  district: 'District',
  classYear: 'Class year',
  linkStatus: 'Link status',
  offerCount: 'Offers',
  'claim.status': 'Claim status',
  'claim.claimNumber': 'Claim number',
  lastActivityAt: 'Last activity',
};

/** Institution users see only the students who claimed a spot at their college. */
const scoped = (caller: MockUser) =>
  caller.institution ? rows.filter((row) => row.claimInstitutionCode === caller.institution?.code) : rows;

const toDto = ({ claimInstitutionCode: _hidden, ...row }: MockStudentRow): StudentRowDto => row;

const respond = (result: unknown) => (result instanceof Response ? result : ok(result));

export const studentHandlers = [
  http.get(api('/console/students'), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'students.view');
    if (caller instanceof Response) return caller;
    return respond(gridPage(scoped(caller), new URL(request.url), studentGrid, toDto));
  }),

  http.get(api('/console/students/values'), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'students.view');
    if (caller instanceof Response) return caller;
    return respond(gridValues(scoped(caller), new URL(request.url), studentGrid));
  }),

  http.get(api('/console/students/export'), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'students.view');
    if (caller instanceof Response) return caller;
    const response = gridExport(scoped(caller), new URL(request.url), studentGrid, EXPORT_HEADERS);
    if (response.ok) {
      auditWriter(caller, null)('Grid.Exported', 'Grid', 'students');
      saveDb();
    }
    return response;
  }),
];
