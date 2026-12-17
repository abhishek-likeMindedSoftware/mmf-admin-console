import type { DocumentTemplateCode } from '@mmf/shared';
import { z } from 'zod';

// The upload rules of DocumentTemplateService in the API, which checks every upload again and is the authority.

/** DocumentTemplateService.MaxBytes and Extension. */
export const TEMPLATE_MAX_BYTES = 10 * 1024 * 1024;
export const TEMPLATE_EXTENSION = '.docx';
export const TEMPLATE_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/** DocumentTemplateService.MaxTitleLength. */
export const TEMPLATE_TITLE_MAX = 150;

export const TEMPLATE_CODES: { code: DocumentTemplateCode; label: string }[] = [
  { code: 'claim_receipt', label: 'Claim receipt' },
  { code: 'offer_letter', label: 'Offer letter' },
  { code: 'withdrawal_confirmation', label: 'Withdrawal confirmation' },
];

/** A template code as its name ("Claim receipt"). */
export const templateCodeLabel = (code: string) => TEMPLATE_CODES.find((item) => item.code === code)?.label ?? code;

/**
 * What the upload panel offers. `new`: a template in a language it has no version in yet. `version`: a new version of a
 * template and language that already exist.
 */
export type UploadMode = 'new' | 'version';

/** The languages each code has a version in (any status). */
export function languagesByCode(templates: readonly { code: string; language: string }[]): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();
  for (const template of templates) {
    const languages = result.get(template.code) ?? new Set<string>();
    languages.add(template.language);
    result.set(template.code, languages);
  }
  return result;
}

/** The languages the panel offers for a code, in list order. */
export function uploadLanguages<T extends { code: string }>(
  mode: UploadMode,
  code: string,
  existing: Map<string, Set<string>>,
  languages: readonly T[],
): T[] {
  const has = existing.get(code) ?? new Set<string>();
  return languages.filter((language) => (mode === 'new' ? !has.has(language.code) : has.has(language.code)));
}

/** The codes the panel offers: those with at least one language to offer. */
export function uploadCodes(
  mode: UploadMode,
  existing: Map<string, Set<string>>,
  languages: readonly { code: string }[],
): typeof TEMPLATE_CODES {
  return TEMPLATE_CODES.filter((item) => uploadLanguages(mode, item.code, existing, languages).length > 0);
}

/** Why a chosen file cannot be uploaded, or null when it can. */
export function templateFileProblem(file: File | null | undefined): string | null {
  if (!file) return 'Choose a Word file (.docx).';
  if (!file.name.toLowerCase().endsWith(TEMPLATE_EXTENSION)) return 'Upload a Word file (.docx).';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > TEMPLATE_MAX_BYTES) return 'The file is larger than 10 MB.';
  return null;
}

export const uploadTemplateSchema = z
  .object({
    code: z.string().min(1, 'Choose the template.'),
    language: z.string().min(1, 'Choose the language.'),
    title: z
      .string()
      .trim()
      .min(1, 'Enter a title.')
      .max(TEMPLATE_TITLE_MAX, `Use ${String(TEMPLATE_TITLE_MAX)} characters or fewer.`),
    file: z.custom<FileList | undefined>(),
  })
  .superRefine(({ file }, context) => {
    const problem = templateFileProblem(file?.[0]);
    if (problem) context.addIssue({ code: 'custom', path: ['file'], message: problem });
  });
export type UploadTemplateForm = z.infer<typeof uploadTemplateSchema>;
