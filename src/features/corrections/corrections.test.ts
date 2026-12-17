import { describe, expect, it } from 'vitest';
import { CORRECTIONS_DEFAULT, correctionFieldLabel, correctionViews, isOpenCorrection } from './corrections';

describe('corrections', () => {
  it('labels the fields the API sends and keeps a new field as it is', () => {
    expect(correctionFieldLabel('LastName')).toBe('Legal last name');
    expect(correctionFieldLabel('DateOfBirth')).toBe('Date of birth');
    expect(correctionFieldLabel('Pronouns')).toBe('Pronouns');
  });

  it('opens on all requests and offers the four system views', () => {
    expect(CORRECTIONS_DEFAULT.filters).toEqual([]);
    expect(correctionViews.map((view) => view.key)).toEqual(['all', 'open', 'approved', 'rejected']);
    expect(correctionViews[0]?.state).toEqual(CORRECTIONS_DEFAULT);
  });

  it('treats only submitted and in review requests as open', () => {
    expect(isOpenCorrection({ status: 'Submitted' })).toBe(true);
    expect(isOpenCorrection({ status: 'InReview' })).toBe(true);
    expect(isOpenCorrection({ status: 'Approved' })).toBe(false);
    expect(isOpenCorrection({ status: 'Rejected' })).toBe(false);
  });
});
