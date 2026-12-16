import type { CreateDocumentRequestRequest } from '@mmf/shared';
import { z } from 'zod';

/** The same limits as the API (ConsoleDocumentService). */
export const TITLE_MAX = 150;
export const INSTRUCTIONS_MAX = 500;
const SASID_LENGTH = 10;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const digits = (value: string) => value.replace(/\D/g, '');

export const ACCEPT = 'Accept';
export const RETURN = 'Return';

export const newRequestSchema = z.object({
  sasid: z.string().refine((value) => digits(value).length === SASID_LENGTH, "Enter the student's 10-digit SASID."),
  title: z.string().trim().min(1, 'Name the document.').max(TITLE_MAX, `Use at most ${String(TITLE_MAX)} characters.`),
  instructions: z.string().trim().max(INSTRUCTIONS_MAX, `Keep the instructions under ${String(INSTRUCTIONS_MAX)} characters.`),
  dueDate: z.string().refine((value) => value === '' || ISO_DATE.test(value), 'Enter the date as mm/dd/yyyy.'),
});

/** The same form for one known student (Student 360): no SASID to enter. */
export const studentRequestSchema = newRequestSchema.extend({ sasid: z.string() });

export type NewRequestForm = z.infer<typeof newRequestSchema>;

/** The form as the API takes it: the SASID's digits, and empty optional fields left out. */
export function toCreateRequest(values: NewRequestForm, studentId?: string): CreateDocumentRequestRequest {
  const instructions = values.instructions.trim();
  return {
    ...(studentId ? { studentId } : { sasid: digits(values.sasid) }),
    title: values.title.trim(),
    ...(instructions ? { instructions } : {}),
    ...(values.dueDate ? { dueDate: values.dueDate } : {}),
  };
}

/** A file size as people read it: bytes, KB or MB. */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} bytes`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
