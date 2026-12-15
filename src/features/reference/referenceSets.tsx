import {
  type ChannelDto,
  DateText,
  type HighSchoolDto,
  type InstitutionDto,
  type InterestAreaDto,
  type LookupValueDto,
  type ProgramRefDto,
  StatusBadge,
  type TermDetailDto,
  easternToUtc,
  humanize,
  isIsoDate,
  isTime,
  reasonSchema,
  toEasternParts,
} from '@mmf/shared';
import { z } from 'zod';
import type { ReferenceSet } from '@/app/paths';
import type { GridColumn } from '@/components/grid';
import { EMAIL_MAX, PHONE_MAX, PHONE_PATTERN } from '@/features/auth/schemas';

// The Reference Data screens (DHE_CONSOLE_PLAN.md sections 8.3 and 11, C8): one config per set drives the grid and the
// add and edit form. The limits and patterns mirror the API's DTO checks (Shared/DTOs/Reference/ReferenceDtos.cs).

export type FieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'date' | 'time';
/** Pick lists that come from the API: colleges, interest areas and lookup lists. */
export type OptionSource = 'institutions' | 'interestAreas' | 'lookupCategories';

export interface ReferenceField {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  maxLength?: number;
  pattern?: { regex: RegExp; message: string };
  min?: number;
  max?: number;
  /** Fixed choices for a select. */
  options?: readonly { value: string; label: string }[];
  /** Choices from the API for a select. */
  source?: OptionSource;
  /** Codes, and the parent of a program or lookup value, cannot change once created. */
  lockedOnEdit?: boolean;
  hint?: string;
  /** Two short fields share a row. */
  half?: boolean;
}

export type ReferenceFormValues = Record<string, string | boolean>;

export interface ReferenceSetConfig<T extends { id: string }> {
  set: ReferenceSet;
  title: string;
  /** "college", for "Add college" and "Edit college". */
  singular: string;
  description: string;
  searchPlaceholder: string;
  columns: GridColumn<T>[];
  fields: ReferenceField[];
  toForm: (item: T | null) => ReferenceFormValues;
  toItem: (values: ReferenceFormValues) => object;
  /** A check across fields; returns the field and message that fail. */
  check?: (values: ReferenceFormValues) => { field: string; message: string } | null;
  /** The name shown in the edit panel title. */
  name: (item: T) => string;
}

const CODE = { regex: /^[A-Za-z0-9][A-Za-z0-9_-]*$/, message: 'Use letters, numbers, underscores or hyphens, starting with a letter or number.' };
const SLUG = { regex: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Use lowercase letters and numbers separated by single hyphens.' };
const SECRET_NAME = {
  regex: /^[A-Za-z0-9-]+$/,
  message: 'Enter the key vault secret name (letters, numbers and hyphens), never the secret itself.',
};
const PHONE = { regex: PHONE_PATTERN, message: 'Enter a phone number like 617-555-0100.' };
const URL_PATTERN = { regex: /^https?:\/\/\S+$/, message: 'Enter the full address, starting with https://.' };
const EMAIL = { regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter an email like name@example.org.' };

const SEGMENTS = [
  { value: 'CommunityCollege', label: 'Community college' },
  { value: 'StateUniversity', label: 'State university' },
  { value: 'UMass', label: 'UMass' },
] as const;
const REGIONS = ['Western', 'Central', 'Northeast', 'MetroBoston', 'Southeast'].map((value) => ({ value, label: humanize(value) }));
const CREDENTIALS = ['Certificate', 'Associate', 'Bachelor'].map((value) => ({ value, label: value }));
const CHANNEL_TYPES = [
  { value: 'RestApi', label: 'REST API' },
  { value: 'Sftp', label: 'SFTP' },
  { value: 'Crm', label: 'CRM' },
] as const;

const text = (value: ReferenceFormValues[string] | undefined) => (typeof value === 'string' ? value.trim() : '');
const optional = (value: ReferenceFormValues[string] | undefined) => text(value) || null;
const flag = (value: ReferenceFormValues[string] | undefined) => value === true;
const number = (value: ReferenceFormValues[string] | undefined) => Number(text(value));
const optionalNumber = (value: ReferenceFormValues[string] | undefined) => (text(value) === '' ? null : Number(text(value)));

const activeColumn = <T extends { isActive: boolean }>(): GridColumn<T> => ({
  field: 'isActive',
  header: 'Active',
  value: (row) => String(row.isActive),
  render: (row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />,
  valueLabel: (value) => (value === 'true' ? 'Active' : 'Inactive'),
  filter: 'values',
  groupable: true,
});

const yesNoColumn = <T,>(field: string, header: string, read: (row: T) => boolean): GridColumn<T> => ({
  field,
  header,
  value: (row) => String(read(row)),
  render: (row) => (read(row) ? 'Yes' : 'No'),
  valueLabel: (value) => (value === 'true' ? 'Yes' : 'No'),
  filter: 'values',
});

const enumColumn = <T,>(field: string, header: string, read: (row: T) => string): GridColumn<T> => ({
  field,
  header,
  value: read,
  render: (row) => humanize(read(row)),
  valueLabel: humanize,
  filter: 'values',
  groupable: true,
});

/** A code column filtered by its values (colleges, interest areas). */
const codeColumn = <T,>(field: string, header: string, read: (row: T) => string): GridColumn<T> => ({
  field,
  header,
  value: read,
  filter: 'values',
  groupable: true,
});

const textColumn = <T,>(field: string, header: string, read: (row: T) => string | null, width?: number): GridColumn<T> => ({
  field,
  header,
  value: read,
  filter: 'text',
  ...(width ? { width } : {}),
});

/** A time as its Eastern date and time fields (`{name}Date`, `{name}Time`). */
const easternFields = (name: string, value: string | null): ReferenceFormValues => {
  const parts = value ? toEasternParts(value) : { date: '', time: '' };
  return { [`${name}Date`]: parts.date, [`${name}Time`]: parts.time };
};

export const institutionsConfig: ReferenceSetConfig<InstitutionDto> = {
  set: 'institutions',
  title: 'Institutions',
  singular: 'college',
  description: 'The public colleges in the program, their profile in the portal and whether they take part this year.',
  searchPlaceholder: 'Code, name or city',
  columns: [
    textColumn('code', 'Code', (i) => i.code, 100),
    {
      field: 'name',
      header: 'Name',
      value: (i) => i.name,
      render: (i) => (
        <>
          {i.name}
          <span className="d-block small text-secondary">{i.shortName}</span>
        </>
      ),
      filter: 'text',
      exportFields: ['name', 'shortName'],
      width: 280,
    },
    enumColumn('segment', 'Segment', (i) => i.segment),
    enumColumn('region', 'Region', (i) => i.region),
    textColumn('city', 'City', (i) => i.city),
    yesNoColumn('housingAvailable', 'Housing', (i) => i.housingAvailable),
    yesNoColumn('isParticipating', 'Participating', (i) => i.isParticipating),
    activeColumn(),
  ],
  fields: [
    { name: 'code', label: 'Code', kind: 'text', required: true, maxLength: 20, pattern: CODE, lockedOnEdit: true, half: true },
    { name: 'shortName', label: 'Short name', kind: 'text', required: true, maxLength: 60, half: true },
    { name: 'name', label: 'Full name', kind: 'text', required: true, maxLength: 150 },
    {
      name: 'slug',
      label: 'Web address name',
      kind: 'text',
      required: true,
      maxLength: 80,
      pattern: SLUG,
      hint: 'Used in portal links, such as salem-state.',
    },
    { name: 'segment', label: 'Segment', kind: 'select', required: true, options: SEGMENTS, half: true },
    { name: 'region', label: 'Region', kind: 'select', required: true, options: REGIONS, half: true },
    { name: 'city', label: 'City', kind: 'text', required: true, maxLength: 80 },
    { name: 'latitude', label: 'Latitude', kind: 'number', required: true, min: -90, max: 90, half: true },
    { name: 'longitude', label: 'Longitude', kind: 'number', required: true, min: -180, max: 180, half: true },
    { name: 'websiteUrl', label: 'Website', kind: 'text', maxLength: 250, pattern: URL_PATTERN },
    { name: 'admissionsEmail', label: 'Admissions email', kind: 'text', maxLength: EMAIL_MAX, pattern: EMAIL, half: true },
    { name: 'admissionsPhone', label: 'Admissions phone', kind: 'text', maxLength: PHONE_MAX, pattern: PHONE, half: true },
    { name: 'undergraduateEnrollment', label: 'Undergraduate enrollment', kind: 'number', min: 0, max: 1_000_000 },
    { name: 'overview', label: 'Overview', kind: 'textarea', maxLength: 4000 },
    { name: 'highlights', label: 'Highlights', kind: 'textarea', maxLength: 4000 },
    { name: 'housingAvailable', label: 'Housing available', kind: 'checkbox' },
    { name: 'isParticipating', label: 'Taking part in direct admissions', kind: 'checkbox' },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (i) => ({
    code: i?.code ?? '',
    shortName: i?.shortName ?? '',
    name: i?.name ?? '',
    slug: i?.slug ?? '',
    segment: i?.segment ?? '',
    region: i?.region ?? '',
    city: i?.city ?? '',
    latitude: i ? String(i.latitude) : '',
    longitude: i ? String(i.longitude) : '',
    websiteUrl: i?.websiteUrl ?? '',
    admissionsEmail: i?.admissionsEmail ?? '',
    admissionsPhone: i?.admissionsPhone ?? '',
    undergraduateEnrollment: i?.undergraduateEnrollment == null ? '' : String(i.undergraduateEnrollment),
    overview: i?.overview ?? '',
    highlights: i?.highlights ?? '',
    housingAvailable: i?.housingAvailable ?? false,
    isParticipating: i?.isParticipating ?? true,
    isActive: i?.isActive ?? true,
  }),
  toItem: (v) => ({
    code: text(v.code),
    shortName: text(v.shortName),
    name: text(v.name),
    slug: text(v.slug),
    segment: text(v.segment),
    region: text(v.region),
    city: text(v.city),
    latitude: number(v.latitude),
    longitude: number(v.longitude),
    websiteUrl: optional(v.websiteUrl),
    admissionsEmail: optional(v.admissionsEmail),
    admissionsPhone: optional(v.admissionsPhone),
    undergraduateEnrollment: optionalNumber(v.undergraduateEnrollment),
    overview: optional(v.overview),
    highlights: optional(v.highlights),
    housingAvailable: flag(v.housingAvailable),
    isParticipating: flag(v.isParticipating),
    isActive: flag(v.isActive),
  }),
  name: (i) => i.shortName,
};

export const programsConfig: ReferenceSetConfig<ProgramRefDto> = {
  set: 'programs',
  title: 'Programs',
  singular: 'program',
  description: 'The programs each college offers, their credential and interest area, and whether they take direct admissions.',
  searchPlaceholder: 'College, code or name',
  columns: [
    codeColumn('institutionCode', 'College', (p) => p.institutionCode),
    textColumn('code', 'Code', (p) => p.code, 120),
    textColumn('name', 'Name', (p) => p.name, 260),
    enumColumn('credential', 'Credential', (p) => p.credential),
    codeColumn('interestAreaCode', 'Interest area', (p) => p.interestAreaCode),
    yesNoColumn('directAdmissionEligible', 'Direct admission', (p) => p.directAdmissionEligible),
    activeColumn(),
  ],
  fields: [
    { name: 'institutionCode', label: 'College', kind: 'select', required: true, source: 'institutions', lockedOnEdit: true },
    { name: 'code', label: 'Code', kind: 'text', required: true, maxLength: 30, pattern: CODE, lockedOnEdit: true, half: true },
    { name: 'credential', label: 'Credential', kind: 'select', required: true, options: CREDENTIALS, half: true },
    { name: 'name', label: 'Name', kind: 'text', required: true, maxLength: 150 },
    { name: 'interestAreaCode', label: 'Interest area', kind: 'select', required: true, source: 'interestAreas' },
    { name: 'directAdmissionEligible', label: 'Takes direct admissions', kind: 'checkbox' },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (p) => ({
    institutionCode: p?.institutionCode ?? '',
    code: p?.code ?? '',
    credential: p?.credential ?? '',
    name: p?.name ?? '',
    interestAreaCode: p?.interestAreaCode ?? '',
    directAdmissionEligible: p?.directAdmissionEligible ?? true,
    isActive: p?.isActive ?? true,
  }),
  toItem: (v) => ({
    institutionCode: text(v.institutionCode),
    code: text(v.code),
    credential: text(v.credential),
    name: text(v.name),
    interestAreaCode: text(v.interestAreaCode),
    directAdmissionEligible: flag(v.directAdmissionEligible),
    isActive: flag(v.isActive),
  }),
  name: (p) => p.name,
};

export const termsConfig: ReferenceSetConfig<TermDetailDto> = {
  set: 'terms',
  title: 'Terms',
  singular: 'term',
  description: 'The terms students are admitted for, their claim window and deadlines (Eastern Time), and the current term.',
  searchPlaceholder: 'Code or name',
  columns: [
    textColumn('code', 'Code', (t) => t.code, 100),
    textColumn('name', 'Name', (t) => t.name),
    { field: 'startDate', header: 'Starts', value: (t) => t.startDate, render: (t) => <DateText value={t.startDate} format="date" />, filter: 'date' },
    { field: 'claimWindowOpensAt', header: 'Claims open', value: (t) => t.claimWindowOpensAt, render: (t) => <DateText value={t.claimWindowOpensAt} />, filter: 'date' },
    { field: 'claimDeadlineAt', header: 'Claim deadline', value: (t) => t.claimDeadlineAt, render: (t) => <DateText value={t.claimDeadlineAt} />, filter: 'date' },
    yesNoColumn('isCurrent', 'Current', (t) => t.isCurrent),
  ],
  fields: [
    { name: 'code', label: 'Code', kind: 'text', required: true, maxLength: 10, pattern: CODE, lockedOnEdit: true, half: true },
    { name: 'name', label: 'Name', kind: 'text', required: true, maxLength: 40, half: true },
    { name: 'startDate', label: 'Term starts', kind: 'date', required: true },
    { name: 'claimWindowOpensAtDate', label: 'Claims open (date)', kind: 'date', required: true, half: true },
    { name: 'claimWindowOpensAtTime', label: 'Time (ET, 24-hour)', kind: 'time', required: true, half: true },
    { name: 'claimDeadlineAtDate', label: 'Claim deadline (date)', kind: 'date', required: true, half: true },
    { name: 'claimDeadlineAtTime', label: 'Time (ET, 24-hour)', kind: 'time', required: true, half: true },
    { name: 'changeSelectionDeadlineAtDate', label: 'Change deadline (date)', kind: 'date', half: true },
    { name: 'changeSelectionDeadlineAtTime', label: 'Time (ET, 24-hour)', kind: 'time', half: true },
    {
      name: 'isCurrent',
      label: 'Current term',
      kind: 'checkbox',
      hint: 'Making this term current makes the previous one not current.',
    },
  ],
  toForm: (t) => ({
    code: t?.code ?? '',
    name: t?.name ?? '',
    startDate: t?.startDate ?? '',
    ...easternFields('claimWindowOpensAt', t?.claimWindowOpensAt ?? null),
    ...easternFields('claimDeadlineAt', t?.claimDeadlineAt ?? null),
    ...easternFields('changeSelectionDeadlineAt', t?.changeSelectionDeadlineAt ?? null),
    isCurrent: t?.isCurrent ?? false,
  }),
  toItem: (v) => ({
    code: text(v.code),
    name: text(v.name),
    startDate: text(v.startDate),
    claimWindowOpensAt: easternToUtc(text(v.claimWindowOpensAtDate), text(v.claimWindowOpensAtTime)),
    claimDeadlineAt: easternToUtc(text(v.claimDeadlineAtDate), text(v.claimDeadlineAtTime)),
    changeSelectionDeadlineAt: easternToUtc(text(v.changeSelectionDeadlineAtDate), text(v.changeSelectionDeadlineAtTime)),
    isCurrent: flag(v.isCurrent),
  }),
  check: (v) => {
    const date = text(v.changeSelectionDeadlineAtDate);
    const time = text(v.changeSelectionDeadlineAtTime);
    if ((date === '') !== (time === '')) {
      return { field: date === '' ? 'changeSelectionDeadlineAtDate' : 'changeSelectionDeadlineAtTime', message: 'Enter both the date and the time, or neither.' };
    }
    const opens = easternToUtc(text(v.claimWindowOpensAtDate), text(v.claimWindowOpensAtTime));
    const deadline = easternToUtc(text(v.claimDeadlineAtDate), text(v.claimDeadlineAtTime));
    if (opens && deadline && deadline <= opens) {
      return { field: 'claimDeadlineAtDate', message: 'The claim deadline must be after claims open.' };
    }
    return null;
  },
  name: (t) => t.name,
};

export const highSchoolsConfig: ReferenceSetConfig<HighSchoolDto> = {
  set: 'high-schools',
  title: 'High Schools',
  singular: 'high school',
  description: 'The high schools in the DESE data, used on student records and in identity questions.',
  searchPlaceholder: 'DESE code, name, district or city',
  columns: [
    textColumn('deseOrgCode', 'DESE code', (h) => h.deseOrgCode, 120),
    textColumn('name', 'Name', (h) => h.name, 260),
    { ...textColumn('district', 'District', (h) => h.district), groupable: true },
    textColumn('city', 'City', (h) => h.city),
    activeColumn(),
  ],
  fields: [
    { name: 'deseOrgCode', label: 'DESE code', kind: 'text', required: true, maxLength: 10, pattern: CODE, lockedOnEdit: true },
    { name: 'name', label: 'Name', kind: 'text', required: true, maxLength: 150 },
    { name: 'district', label: 'District', kind: 'text', required: true, maxLength: 150, half: true },
    { name: 'city', label: 'City', kind: 'text', required: true, maxLength: 80, half: true },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (h) => ({
    deseOrgCode: h?.deseOrgCode ?? '',
    name: h?.name ?? '',
    district: h?.district ?? '',
    city: h?.city ?? '',
    isActive: h?.isActive ?? true,
  }),
  toItem: (v) => ({
    deseOrgCode: text(v.deseOrgCode),
    name: text(v.name),
    district: text(v.district),
    city: text(v.city),
    isActive: flag(v.isActive),
  }),
  name: (h) => h.name,
};

export const interestAreasConfig: ReferenceSetConfig<InterestAreaDto> = {
  set: 'interest-areas',
  title: 'Interest Areas',
  singular: 'interest area',
  description: 'The study areas students choose from and programs belong to.',
  searchPlaceholder: 'Code or name',
  columns: [
    textColumn('code', 'Code', (a) => a.code, 160),
    textColumn('name', 'Name', (a) => a.name, 240),
    { field: 'sortOrder', header: 'Order', value: (a) => a.sortOrder, filter: 'number', align: 'end' },
  ],
  fields: [
    { name: 'code', label: 'Code', kind: 'text', required: true, maxLength: 30, pattern: CODE, lockedOnEdit: true },
    { name: 'name', label: 'Name', kind: 'text', required: true, maxLength: 80 },
    { name: 'sortOrder', label: 'Order', kind: 'number', required: true, min: 0, max: 10_000 },
  ],
  toForm: (a) => ({ code: a?.code ?? '', name: a?.name ?? '', sortOrder: a ? String(a.sortOrder) : '0' }),
  toItem: (v) => ({ code: text(v.code), name: text(v.name), sortOrder: number(v.sortOrder) }),
  name: (a) => a.name,
};

export const lookupsConfig: ReferenceSetConfig<LookupValueDto> = {
  set: 'lookups',
  title: 'Lookups',
  singular: 'value',
  description: 'The values of each pick list: relationships, languages, priorities, withdraw and correction reasons, and the choice lists of profile questions.',
  searchPlaceholder: 'List, code or label',
  columns: [
    { ...codeColumn('category', 'List', (v) => v.category), width: 180 },
    textColumn('code', 'Code', (v) => v.code, 160),
    textColumn('label', 'Label', (v) => v.label, 240),
    { field: 'sortOrder', header: 'Order', value: (v) => v.sortOrder, filter: 'number', align: 'end' },
    activeColumn(),
  ],
  fields: [
    { name: 'category', label: 'List', kind: 'select', required: true, source: 'lookupCategories', lockedOnEdit: true },
    {
      name: 'code',
      label: 'Code',
      kind: 'text',
      required: true,
      maxLength: 40,
      pattern: CODE,
      lockedOnEdit: true,
      hint: 'Answers keep the code, so it cannot change later.',
    },
    { name: 'label', label: 'Label', kind: 'text', required: true, maxLength: 100 },
    { name: 'sortOrder', label: 'Order', kind: 'number', required: true, min: 0, max: 10_000 },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (v) => ({
    category: v?.category ?? '',
    code: v?.code ?? '',
    label: v?.label ?? '',
    sortOrder: v ? String(v.sortOrder) : '0',
    isActive: v?.isActive ?? true,
  }),
  toItem: (v) => ({
    category: text(v.category),
    code: text(v.code),
    label: text(v.label),
    sortOrder: number(v.sortOrder),
    isActive: flag(v.isActive),
  }),
  name: (v) => v.label,
};

export const channelsConfig: ReferenceSetConfig<ChannelDto> = {
  set: 'channels',
  title: 'Channels',
  singular: 'channel',
  description: 'How each college receives claims. One active channel per college. Secrets live in the key vault; only their names are kept here.',
  searchPlaceholder: 'College, endpoint or secret name',
  columns: [
    codeColumn('institutionCode', 'College', (c) => c.institutionCode),
    {
      ...enumColumn('channelType', 'Type', (c) => c.channelType),
      render: (c) => CHANNEL_TYPES.find((t) => t.value === c.channelType)?.label ?? c.channelType,
    },
    textColumn('endpointUrl', 'Endpoint', (c) => c.endpointUrl, 280),
    textColumn('secretName', 'Secret name', (c) => c.secretName),
    textColumn('payloadVersion', 'Payload version', (c) => c.payloadVersion),
    activeColumn(),
  ],
  fields: [
    { name: 'institutionCode', label: 'College', kind: 'select', required: true, source: 'institutions', lockedOnEdit: true },
    { name: 'channelType', label: 'Type', kind: 'select', required: true, options: CHANNEL_TYPES, half: true },
    { name: 'payloadVersion', label: 'Payload version', kind: 'text', required: true, maxLength: 10, half: true },
    {
      name: 'endpointUrl',
      label: 'Endpoint',
      kind: 'text',
      required: true,
      maxLength: 250,
      hint: 'The full address: https:// for REST API and CRM, sftp:// for SFTP.',
    },
    { name: 'secretName', label: 'Secret name', kind: 'text', maxLength: 100, pattern: SECRET_NAME, hint: 'The name in the key vault, never the secret.' },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (c) => ({
    institutionCode: c?.institutionCode ?? '',
    channelType: c?.channelType ?? '',
    payloadVersion: c?.payloadVersion ?? '1.0',
    endpointUrl: c?.endpointUrl ?? '',
    secretName: c?.secretName ?? '',
    isActive: c?.isActive ?? true,
  }),
  toItem: (v) => ({
    institutionCode: text(v.institutionCode),
    channelType: text(v.channelType),
    payloadVersion: text(v.payloadVersion),
    endpointUrl: optional(v.endpointUrl),
    secretName: optional(v.secretName),
    isActive: flag(v.isActive),
  }),
  check: (v) => {
    const endpoint = text(v.endpointUrl);
    const scheme = v.channelType === 'Sftp' ? 'sftp://' : 'https://';
    return endpoint && !endpoint.toLowerCase().startsWith(scheme)
      ? { field: 'endpointUrl', message: `Enter the full ${scheme} address.` }
      : null;
  },
  name: (c) => `${c.institutionCode} channel`,
};

/** Every set by its route segment. */
export const referenceConfigs = {
  institutions: institutionsConfig,
  programs: programsConfig,
  terms: termsConfig,
  'high-schools': highSchoolsConfig,
  'interest-areas': interestAreasConfig,
  lookups: lookupsConfig,
  channels: channelsConfig,
} as const satisfies Record<ReferenceSet, ReferenceSetConfig<never>>;

export const isReferenceSet = (value: string | undefined): value is ReferenceSet =>
  value !== undefined && Object.hasOwn(referenceConfigs, value);

/** The form's zod schema from the set's fields, plus the reason and the set's cross-field check. */
export function referenceSchema(fields: ReferenceField[], check?: ReferenceSetConfig<never>['check']) {
  const shape: Record<string, z.ZodType> = { reason: reasonSchema };
  for (const field of fields) {
    if (field.kind === 'checkbox') {
      shape[field.name] = z.boolean();
      continue;
    }
    let schema = z.string().trim();
    if (field.required) schema = schema.min(1, field.kind === 'select' ? `Choose the ${field.label.toLowerCase()}.` : `Enter the ${field.label.toLowerCase()}.`);
    if (field.maxLength) schema = schema.max(field.maxLength, `Use ${field.maxLength} characters or fewer.`);
    shape[field.name] = schema.superRefine((value, ctx) => {
      if (value === '') return;
      const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
      if (field.pattern && !field.pattern.regex.test(value)) fail(field.pattern.message);
      if (field.kind === 'date' && !isIsoDate(value)) fail('Enter a date as mm/dd/yyyy.');
      if (field.kind === 'time' && !isTime(value)) fail('Enter a time like 09:00 or 23:59.');
      if (field.kind === 'number') {
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) fail('Enter a number.');
        else if ((field.min !== undefined && parsed < field.min) || (field.max !== undefined && parsed > field.max))
          fail(`Enter a number from ${String(field.min ?? '')} to ${String(field.max ?? '')}.`);
      }
    });
  }
  return z.object(shape).superRefine((values, ctx) => {
    const failure = check?.(values as ReferenceFormValues);
    if (failure) ctx.addIssue({ code: 'custom', message: failure.message, path: [failure.field] });
  });
}
