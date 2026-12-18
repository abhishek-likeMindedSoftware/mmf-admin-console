import { editRecordSchema, editRecordValues, toUpdateRecordRequest } from './editRecord';

const profile = {
  record: {
    firstName: 'Maya',
    middleName: null,
    lastName: 'Santos',
    suffix: null,
    dateOfBirth: '2008-03-09',
    highSchoolCode: '02580505',
    graduationYear: 2027,
  },
  dese: {
    addressLine1: '12 Example St',
    addressLine2: null,
    city: 'Salem',
    state: 'MA',
    postalCode: '01970',
    middleSchoolName: null,
  },
};
const reason = 'Student called to correct her middle school.';

describe('Edit record', () => {
  it('starts from the record as it is now, with blanks for empty values and no reason', () => {
    const values = editRecordValues(profile);

    expect(values).toMatchObject({ firstName: 'Maya', middleName: '', graduationYear: '2027', middleSchoolName: '', reason: '' });
    expect(editRecordSchema.safeParse(values).success).toBe(false);
    expect(editRecordSchema.safeParse({ ...values, reason }).success).toBe(true);
  });

  it('sends blank optional text as null and the year as a number', () => {
    const values = { ...editRecordValues(profile), middleSchoolName: ' Riverside Middle School ', suffix: ' ', reason };

    expect(toUpdateRecordRequest(values)).toMatchObject({
      middleName: null,
      suffix: null,
      middleSchoolName: 'Riverside Middle School',
      graduationYear: 2027,
      highSchoolCode: '02580505',
      reason,
    });
  });

  it('refuses a missing name, a bad year and a long middle school', () => {
    const result = editRecordSchema.safeParse({
      ...editRecordValues(profile),
      firstName: ' ',
      graduationYear: '27',
      middleSchoolName: 'x'.repeat(151),
      reason,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(['firstName', 'graduationYear', 'middleSchoolName']),
    );
  });
});
