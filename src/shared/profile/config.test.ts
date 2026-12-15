import { type ConfigQuestionRef, normalizeConfig, validateConfig } from './config';

const bank: ConfigQuestionRef[] = [
  { questionKey: 'household_size', fieldType: 'Number', boundField: null, isActive: true, config: {} },
  { questionKey: 'household_income', fieldType: 'Currency', boundField: null, isActive: true, config: {} },
  { questionKey: 'first_name', fieldType: 'ShortText', boundField: 'Student.FirstName', isActive: true, config: {} },
  { questionKey: 'intro', fieldType: 'Content', boundField: null, isActive: true, config: { markdown: 'Hi' } },
  {
    questionKey: 'calc_a',
    fieldType: 'Calculation',
    boundField: null,
    isActive: true,
    config: { expression: '{calc_b} + 1', resultType: 'number' },
  },
];

const check = (fieldType: Parameters<typeof validateConfig>[0], config: Parameters<typeof validateConfig>[1], questionKey = 'new_q') =>
  validateConfig(fieldType, config, { questionKey, choiceCodes: ['COST', 'HOUSING'], questions: bank });

describe('question settings', () => {
  it('keeps only the settings that apply to the type', () => {
    expect(normalizeConfig('Number', { min: 1, maxLength: 5, statement: 'x', step: 2 })).toEqual({ min: 1, step: 2 });
    expect(normalizeConfig('Content', { markdown: 'Read this', min: 1 })).toEqual({ markdown: 'Read this' });
  });

  it('checks lengths, ranges and patterns', () => {
    expect(check('ShortText', { maxLength: 600 })).toHaveProperty(['config.maxLength']);
    expect(check('ShortText', { minLength: 10, maxLength: 5 })).toHaveProperty(['config.maxLength']);
    expect(check('ShortText', { pattern: '(' })).toHaveProperty(['config.pattern']);
    expect(check('Number', { step: 0.5 })).toHaveProperty(['config.step']);
    expect(check('Decimal', { decimals: 6 })).toHaveProperty(['config.decimals']);
    expect(check('Year', { min: 1800 })).toHaveProperty(['config.min']);
    expect(check('Date', { minDate: '2027-05-01', maxDate: '2027-04-01' })).toHaveProperty(['config.maxDate']);
    expect(check('ShortText', { minLength: 2, maxLength: 50, pattern: '^\\d{5}$' })).toEqual({});
  });

  it('checks choices, files, states and matrices', () => {
    expect(check('Ranking', { allowedChoices: ['COST', 'SIZE'] })).toHaveProperty(['config.allowedChoices']);
    expect(check('MultiChoice', { minSelections: 3, maxSelections: 1 })).toHaveProperty(['config.maxSelections']);
    expect(check('File', { acceptedFileTypes: ['exe'] })).toHaveProperty(['config.acceptedFileTypes']);
    expect(check('File', { maxSizeMb: 30 })).toHaveProperty(['config.maxSizeMb']);
    expect(check('Address', { allowedStates: ['MA', 'XX'] })).toHaveProperty(['config.allowedStates']);
    expect(check('Matrix', {})).toEqual({ 'config.rows': 'Add 1 to 20 rows.', 'config.columns': 'Add 1 to 10 columns.' });
    expect(
      check('Matrix', {
        rows: [{ code: 'a', label: 'A' }],
        columns: [
          { code: 'x', label: 'X' },
          { code: 'x', label: 'Y' },
        ],
      }),
    ).toHaveProperty(['config.columns']);
    expect(
      check('Matrix', { rows: [{ code: 'a', label: 'A' }], columns: [{ code: 'x', label: 'X' }], lockedCells: ['a:y'] }),
    ).toHaveProperty(['config.lockedCells']);
  });

  it('checks what Display, Reference and Calculation point at', () => {
    expect(check('Display', { source: 'student.highSchool' })).toEqual({});
    expect(check('Display', { source: 'answer:household_size' })).toEqual({});
    expect(check('Display', { source: 'student.shoeSize' })).toHaveProperty(['config.source']);
    expect(check('Reference', { referenceKey: 'household_size' })).toEqual({});
    expect(check('Reference', { referenceKey: 'first_name' })).toHaveProperty(['config.referenceKey']);
    expect(check('Reference', { referenceKey: 'intro' })).toHaveProperty(['config.referenceKey']);
    expect(check('Reference', { referenceKey: 'new_q' })).toHaveProperty(['config.referenceKey']);
    expect(check('Calculation', { expression: '{household_income} / {household_size}', resultType: 'currency' })).toEqual({});
    expect(check('Calculation', { expression: '1 +', resultType: 'number' })).toHaveProperty(['config.expression']);
    expect(check('Calculation', { expression: '{nope} * 2', resultType: 'number' })['config.expression']).toBe(
      'Unknown names: {nope}.',
    );
    expect(check('Calculation', { expression: '{household_size}' })).toHaveProperty(['config.resultType']);
    // calc_b reads calc_a, which reads calc_b.
    expect(check('Calculation', { expression: '{calc_a} * 2', resultType: 'number' }, 'calc_b')['config.expression']).toBe(
      'Calculations cannot depend on each other in a circle.',
    );
  });

  it('requires the statement of an Acknowledgement and the text of Content', () => {
    expect(check('Acknowledgement', {})).toHaveProperty(['config.statement']);
    expect(check('Content', {})).toHaveProperty(['config.markdown']);
    expect(check('Signature', {})).toEqual({});
  });
});
