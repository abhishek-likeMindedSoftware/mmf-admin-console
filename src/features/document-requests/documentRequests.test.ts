import { describe, expect, it } from 'vitest';
import { fileSize, newRequestSchema, studentRequestSchema, toCreateRequest } from './documentRequests';

describe('new document request form', () => {
  it('sends the picked student and leaves out empty optional fields', () => {
    const values = newRequestSchema.parse({ studentId: 'stu-1', title: ' Housing form ', instructions: ' ', dueDate: '' });
    expect(toCreateRequest(values)).toEqual({ studentId: 'stu-1', title: 'Housing form' });
  });

  it('sends the instructions and due date when given', () => {
    const values = newRequestSchema.parse({ studentId: 'stu-1', title: 'Transcript', instructions: 'A photo is fine.', dueDate: '2027-05-01' });
    expect(toCreateRequest(values)).toEqual({ studentId: 'stu-1', title: 'Transcript', instructions: 'A photo is fine.', dueDate: '2027-05-01' });
  });

  it('refuses no student, an empty title and an unfinished date', () => {
    const result = newRequestSchema.safeParse({ studentId: '', title: '  ', instructions: '', dueDate: '05/01' });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['studentId', 'title', 'dueDate']));
  });

  it('uses the known student when the page already has one (Student 360, a claim, a delivery)', () => {
    const values = studentRequestSchema.parse({ studentId: '', title: 'Transcript', instructions: '', dueDate: '' });
    expect(toCreateRequest(values, 'stu-9')).toEqual({ studentId: 'stu-9', title: 'Transcript' });
  });
});

describe('fileSize', () => {
  it('reads as bytes, KB or MB', () => {
    expect(fileSize(512)).toBe('512 bytes');
    expect(fileSize(2048)).toBe('2 KB');
    expect(fileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});
