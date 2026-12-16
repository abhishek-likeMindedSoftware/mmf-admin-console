import type { FieldMappingDto } from '@mmf/shared';
import { emptyMapping, formFieldFor, mappingsFormSchema, mappingsFormValues, toMappingDtos } from './dataSources';

const saved: FieldMappingDto[] = [
  { id: 'b', sourceField: 'DOB', targetEntity: 'Student', targetField: 'DateOfBirth', transform: 'ParseDate', isRequired: true, sortOrder: 2 },
  { id: 'a', sourceField: 'SASID', targetEntity: 'Student', targetField: 'Sasid', transform: 'Digits', isRequired: true, sortOrder: 1 },
];

describe('field mappings form', () => {
  it('starts from the saved mappings in their saved order', () => {
    const form = mappingsFormValues(saved);

    expect(form.mappings.map((m) => m.sourceField)).toEqual(['SASID', 'DOB']);
    expect(form.mappings[0]).not.toHaveProperty('sortOrder');
  });

  it('saves the rows in the order on screen, numbered from 1, with text trimmed', () => {
    const form = mappingsFormValues(saved);
    const added = { ...emptyMapping(), sourceField: ' PHONE ', targetEntity: 'Student', targetField: 'MobilePhone', transform: 'Digits' as const };

    const dtos = toMappingDtos({ mappings: [added, ...form.mappings] });

    expect(dtos.map((m) => [m.sourceField, m.sortOrder, m.id])).toEqual([
      ['PHONE', 1, null],
      ['SASID', 2, 'a'],
      ['DOB', 3, 'b'],
    ]);
  });

  it('accepts the saved mappings', () => {
    expect(mappingsFormSchema.safeParse(mappingsFormValues(saved)).success).toBe(true);
  });

  it('refuses an empty list, a repeated source field and names the API would refuse', () => {
    const form = mappingsFormValues(saved);
    const issues = (mappings: unknown[]) => {
      const result = mappingsFormSchema.safeParse({ mappings });
      // One entry per box: an empty name breaks both the length and the pattern rule.
      return result.success ? [] : [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    };

    expect(issues([])).toEqual(['mappings']);
    expect(issues([...form.mappings, { ...emptyMapping(), sourceField: 'sasid', targetEntity: 'Student', targetField: 'Sasid' }])).toEqual([
      'mappings.2.sourceField',
    ]);
    expect(issues([{ ...emptyMapping(), sourceField: '-bad', targetEntity: 'student record', targetField: '' }])).toEqual([
      'mappings.0.sourceField',
      'mappings.0.targetEntity',
      'mappings.0.targetField',
    ]);
  });

  it('places API errors on their boxes', () => {
    expect(formFieldFor('mappings[3].sourceField')).toBe('mappings.3.sourceField');
    expect(formFieldFor('mappings[0].transform')).toBe('mappings.0.transform');
    expect(formFieldFor('mappings[0].id')).toBeUndefined();
    expect(formFieldFor('mappings')).toBeUndefined();
  });
});
