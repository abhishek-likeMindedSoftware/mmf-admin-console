import {
  FIX_VALUE_MAX,
  fixFormValues,
  fixRecordSchema,
  OFFER_FILE_COLUMNS,
  OFFER_FILE_MAX_BYTES,
  uploadProblem,
} from './offerFileLayout';

const file = (name: string, size: number) => {
  const item = new File(['x'], name, { type: 'text/csv' });
  Object.defineProperty(item, 'size', { value: size });
  return item;
};

describe('offer file layout (mirrors OfferFileLayout in the API)', () => {
  it('has the 18 layout columns in file order', () => {
    expect(OFFER_FILE_COLUMNS).toHaveLength(18);
    expect(OFFER_FILE_COLUMNS[0]).toBe('sasid');
    expect(OFFER_FILE_COLUMNS.at(-1)).toBe('other_grant_amount');
  });

  it('fills every column for the Fix form, matching keys in any case', () => {
    const values = fixFormValues({ SASID: '1023456789', tuition: '12500', unknown: 'dropped' });
    expect(Object.keys(values)).toEqual([...OFFER_FILE_COLUMNS]);
    expect(values.sasid).toBe('1023456789');
    expect(values.tuition).toBe('12500');
    expect(values.housing).toBe('');
    expect(values).not.toHaveProperty('unknown');
  });

  it('accepts whole dollars or blank in money columns, and refuses commas and cents', () => {
    const base = fixFormValues({});
    expect(fixRecordSchema.safeParse({ ...base, tuition: '12500' }).success).toBe(true);
    expect(fixRecordSchema.safeParse({ ...base, tuition: '' }).success).toBe(true);
    expect(fixRecordSchema.safeParse({ ...base, tuition: '12,500' }).success).toBe(false);
    expect(fixRecordSchema.safeParse({ ...base, pell: '100.50' }).success).toBe(false);
  });

  it('limits every value to the API maximum', () => {
    const base = fixFormValues({});
    const long = 'a'.repeat(FIX_VALUE_MAX + 1);
    expect(fixRecordSchema.safeParse({ ...base, additional_step_note: long }).success).toBe(false);
    expect(fixRecordSchema.safeParse({ ...base, additional_step_note: long.slice(1) }).success).toBe(true);
  });

  it('checks the chosen upload before sending it', () => {
    expect(uploadProblem(null)).toBe('Choose a CSV file.');
    expect(uploadProblem(file('offers.xlsx', 10))).toBe('Upload a CSV file.');
    expect(uploadProblem(file('offers.csv', 0))).toBe('The file is empty.');
    expect(uploadProblem(file('offers.csv', OFFER_FILE_MAX_BYTES + 1))).toBe('The file is larger than 20 MB.');
    expect(uploadProblem(file('Offers.CSV', 1024))).toBeNull();
  });
});
