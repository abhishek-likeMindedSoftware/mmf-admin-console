import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_MAX_BYTES,
  languagesByCode,
  templateCodeLabel,
  templateFileProblem,
  uploadCodes,
  uploadLanguages,
  uploadTemplateSchema,
} from './documentTemplateRules';

const file = (name: string, size: number) => {
  const chosen = new File(['x'], name);
  Object.defineProperty(chosen, 'size', { value: size });
  return chosen;
};

describe('document template upload rules', () => {
  it('accepts a Word file up to 10 MB', () => {
    expect(templateFileProblem(file('Receipt.DOCX', TEMPLATE_MAX_BYTES))).toBeNull();
  });

  it('refuses other files, empty files and files over 10 MB', () => {
    expect(templateFileProblem(undefined)).toBe('Choose a Word file (.docx).');
    expect(templateFileProblem(file('receipt.pdf', 10))).toBe('Upload a Word file (.docx).');
    expect(templateFileProblem(file('receipt.doc', 10))).toBe('Upload a Word file (.docx).');
    expect(templateFileProblem(file('receipt.docx', 0))).toBe('The file is empty.');
    expect(templateFileProblem(file('receipt.docx', TEMPLATE_MAX_BYTES + 1))).toBe('The file is larger than 10 MB.');
  });

  it('needs a code, a language and a title of 150 characters or fewer', () => {
    const result = uploadTemplateSchema.safeParse({ code: '', language: '', title: 'x'.repeat(151), file: undefined });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['code', 'language', 'title']));
  });

  it('names the template codes', () => {
    expect(templateCodeLabel('offer_letter')).toBe('Offer letter');
    expect(templateCodeLabel('unknown_code')).toBe('unknown_code');
  });
});

describe('document template upload choices', () => {
  const languages = [{ code: 'en' }, { code: 'es' }, { code: 'zh' }];
  const existing = languagesByCode([
    { code: 'claim_receipt', language: 'en' },
    { code: 'claim_receipt', language: 'es' },
    { code: 'claim_receipt', language: 'en' },
    { code: 'offer_letter', language: 'en' },
    { code: 'offer_letter', language: 'es' },
    { code: 'offer_letter', language: 'zh' },
  ]);

  it('offers a new template only in a language the code does not have', () => {
    expect(uploadLanguages('new', 'claim_receipt', existing, languages).map((l) => l.code)).toEqual(['zh']);
    expect(uploadLanguages('new', 'withdrawal_confirmation', existing, languages).map((l) => l.code)).toEqual(['en', 'es', 'zh']);
    expect(uploadCodes('new', existing, languages).map((c) => c.code)).toEqual(['claim_receipt', 'withdrawal_confirmation']);
  });

  it('offers a new version only of a template and language that exist', () => {
    expect(uploadLanguages('version', 'claim_receipt', existing, languages).map((l) => l.code)).toEqual(['en', 'es']);
    expect(uploadCodes('version', existing, languages).map((c) => c.code)).toEqual(['claim_receipt', 'offer_letter']);
  });
});
