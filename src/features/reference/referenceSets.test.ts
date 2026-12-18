import { easternToUtc, toEasternParts } from '@mmf/shared';
import {
  channelsConfig,
  highSchoolsConfig,
  institutionsConfig,
  isReferenceSet,
  lookupCategoriesConfig,
  lookupValuesHref,
  lookupsConfig,
  referenceConfigs,
  referenceSchema,
  termsConfig,
} from './referenceSets';

const REASON = 'Adding reference data for the new school year.';

describe('Eastern time fields', () => {
  it('converts Eastern wall-clock times to UTC across daylight saving', () => {
    expect(easternToUtc('2027-05-01', '23:59')).toBe('2027-05-02T03:59:00.000Z');
    expect(easternToUtc('2026-12-01', '09:00')).toBe('2026-12-01T14:00:00.000Z');
    expect(easternToUtc('2026-12-01', '9am')).toBeNull();
    expect(toEasternParts('2027-05-02T03:59:00.000Z')).toEqual({ date: '2027-05-01', time: '23:59' });
  });
});

describe('reference sets', () => {
  it('knows the eight sets', () => {
    expect(Object.keys(referenceConfigs)).toHaveLength(8);
    expect(isReferenceSet('high-schools')).toBe(true);
    expect(isReferenceSet('lookup-categories')).toBe(true);
    expect(isReferenceSet('toString')).toBe(false);
    expect(isReferenceSet(undefined)).toBe(false);
  });

  it('checks fields the way the API does', () => {
    const schema = referenceSchema(highSchoolsConfig.fields, highSchoolsConfig.check);
    const valid = { ...highSchoolsConfig.toForm(null), deseOrgCode: 'DEMO0100', name: 'Lowell High', district: 'Lowell', city: 'Lowell', reason: REASON };
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse({ ...valid, deseOrgCode: 'bad code' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, name: '' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, reason: 'short' }).success).toBe(false);
  });

  it('shows every stored decimal place of a college position', () => {
    const form = institutionsConfig.toForm({ latitude: 41.989, longitude: -71.006 } as Parameters<typeof institutionsConfig.toForm>[0]);
    expect(form.latitude).toBe('41.989000');
    expect(form.longitude).toBe('-71.006000');
  });

  it('asks a college for a full address with a known state and ZIP code', () => {
    const schema = referenceSchema(institutionsConfig.fields, institutionsConfig.check);
    const form = institutionsConfig.toForm(null);
    expect(form.state).toBe('MA');
    const valid = {
      ...form,
      code: 'SSU',
      shortName: 'Salem State',
      name: 'Salem State University',
      slug: 'salem-state',
      segment: 'StateUniversity',
      region: 'Northeast',
      addressLine1: '352 Lafayette Street',
      city: 'Salem',
      postalCode: '01970',
      latitude: '42.5048',
      longitude: '-70.8915',
      reason: REASON,
    };
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse({ ...valid, addressLine1: '' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, state: '' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, postalCode: '1970' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, postalCode: '01970-1234' }).success).toBe(true);
    expect(schema.safeParse({ ...valid, longitude: '-70.891536' }).success).toBe(true);
    expect(schema.safeParse({ ...valid, longitude: '-70.8915361' }).success).toBe(false);
    expect(institutionsConfig.toItem({ ...valid, addressLine2: ' ' })).toMatchObject({ addressLine2: null, state: 'MA', postalCode: '01970' });
  });

  it('checks a lookup category code the way the API does and never sends the system flag', () => {
    const schema = referenceSchema(lookupCategoriesConfig.fields, lookupCategoriesConfig.check);
    const valid = { ...lookupCategoriesConfig.toForm(null), code: 'FavoriteColor', name: 'Favorite colors', reason: REASON };
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse({ ...valid, code: 'favoriteColor' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, code: 'Favorite_Color' }).success).toBe(false);
    expect(lookupCategoriesConfig.toItem(valid)).not.toHaveProperty('isSystem');
  });

  it('saves a lookup value with its list id, never the read-only code or name', () => {
    const value = {
      id: 'v1',
      lookupCategoryId: 'c1',
      category: 'Relationship',
      categoryName: 'Relationships',
      code: 'Aunt',
      label: 'Aunt',
      sortOrder: 9,
      isActive: true,
    };
    expect(lookupsConfig.toItem(lookupsConfig.toForm(value))).toEqual({
      lookupCategoryId: 'c1',
      code: 'Aunt',
      label: 'Aunt',
      sortOrder: 9,
      isActive: true,
    });
    expect(lookupsConfig.fields.find((field) => field.name === 'lookupCategoryId')?.lockedOnEdit).toBe(true);
  });

  it('links a lookup category to its values', () => {
    const url = new URL(lookupValuesHref('SupportNeeds'), 'https://console.test');
    expect(url.pathname).toBe('/reference/lookups');
    expect(url.searchParams.getAll('filter')).toEqual(['category:eq:SupportNeeds']);
  });

  it('round-trips a term through its Eastern date and time fields', () => {
    const term = {
      id: 't1',
      code: 'FA2027',
      name: 'Fall 2027',
      startDate: '2027-09-02',
      claimWindowOpensAt: '2026-12-01T14:00:00.000Z',
      claimDeadlineAt: '2027-05-02T03:59:00.000Z',
      changeSelectionDeadlineAt: null,
      isCurrent: true,
    };
    const form = termsConfig.toForm(term);
    expect(form.claimDeadlineAtDate).toBe('2027-05-01');
    expect(form.claimDeadlineAtTime).toBe('23:59');
    const { id: _id, ...saved } = term;
    expect(termsConfig.toItem(form)).toEqual(saved);
  });

  it('needs both parts of an optional time and a deadline after claims open', () => {
    const form = { ...termsConfig.toForm(null), code: 'FA2028', name: 'Fall 2028', startDate: '2028-09-01' };
    const base = { ...form, claimWindowOpensAtDate: '2027-12-01', claimWindowOpensAtTime: '09:00', claimDeadlineAtDate: '2028-05-01', claimDeadlineAtTime: '23:59' };
    expect(termsConfig.check?.(base)).toBeNull();
    expect(termsConfig.check?.({ ...base, changeSelectionDeadlineAtDate: '2028-05-01' })?.field).toBe('changeSelectionDeadlineAtTime');
    expect(termsConfig.check?.({ ...base, claimDeadlineAtDate: '2027-11-01' })?.field).toBe('claimDeadlineAtDate');
  });

  it('asks for the right address scheme for a channel', () => {
    const form = { ...channelsConfig.toForm(null), channelType: 'Sftp', endpointUrl: 'https://example.org' };
    expect(channelsConfig.check?.(form)?.field).toBe('endpointUrl');
    expect(channelsConfig.check?.({ ...form, endpointUrl: 'sftp://example.org/in' })).toBeNull();
  });

  it('starts a new channel on the institution portal, which needs no address', () => {
    const form = channelsConfig.toForm(null);
    expect(form.channelType).toBe('Portal');
    expect(channelsConfig.check?.({ ...form, endpointUrl: '' })).toBeNull();
    expect(channelsConfig.check?.({ ...form, channelType: 'RestApi', endpointUrl: '' })?.field).toBe('endpointUrl');
  });
});
