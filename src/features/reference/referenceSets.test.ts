import { easternToUtc, toEasternParts } from '@mmf/shared';
import {
  channelsConfig,
  highSchoolsConfig,
  isReferenceSet,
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
  it('knows the seven sets', () => {
    expect(Object.keys(referenceConfigs)).toHaveLength(7);
    expect(isReferenceSet('high-schools')).toBe(true);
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
});
