import { describe, expect, it } from 'vitest';
import { fileSize, newRequestSchema, toCreateRequest } from './documentRequests';

describe('new document request form', () => {
  it('keeps the SASID digits and leaves out empty optional fields', () => {
    const values = newRequestSchema.parse({ sasid: '1012-345-678', title: ' Housing form ', instructions: ' ', dueDate: '' });
    expect(toCreateRequest(values)).toEqual({ sasid: '1012345678', title: 'Housing form' });
  });

  it('sends the instructions and due date when given', () => {
    const values = newRequestSchema.parse({ sasid: '1012345678', title: 'Transcript', instructions: 'A photo is fine.', dueDate: '2027-05-01' });
    expect(toCreateRequest(values)).toEqual({ sasid: '1012345678', title: 'Transcript', instructions: 'A photo is fine.', dueDate: '2027-05-01' });
  });

  it('refuses a short SASID, an empty title and an unfinished date', () => {
    const result = newRequestSchema.safeParse({ sasid: '12345', title: '  ', instructions: '', dueDate: '05/01' });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['sasid', 'title', 'dueDate']));
  });
});

describe('fileSize', () => {
  it('reads as bytes, KB or MB', () => {
    expect(fileSize(512)).toBe('512 bytes');
    expect(fileSize(2048)).toBe('2 KB');
    expect(fileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});
