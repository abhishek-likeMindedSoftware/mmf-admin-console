import type { DataDirection, FieldMappingDto, FieldTransform, SourceType } from '@mmf/shared';
import { z } from 'zod';

/** The actions on a data source (`actions` from the API). */
export const RUN_NOW = 'RunNow';
export const EDIT_MAPPINGS = 'EditMappings';

/** The API's DataSourceService limits (DHE_CONSOLE_PLAN.md section 8.3, Data sources). The API checks them again. */
export const MAPPINGS_MAX = 100;
export const MAPPING_FIELD_MAX = 60;
/** A source column: letters, digits, spaces, dots, dashes or underscores, not starting with a space, dot or dash. */
export const SOURCE_FIELD_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_ .-]*$/;
/** A target entity or field: a PascalCase name such as DateOfBirth. */
export const TARGET_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;

export const TRANSFORMS = ['None', 'Trim', 'Upper', 'ParseDate', 'LookupCode', 'Digits'] as const satisfies readonly FieldTransform[];

export const TRANSFORM_LABELS: Record<FieldTransform, string> = {
  None: 'None',
  Trim: 'Trim spaces',
  Upper: 'Upper case',
  ParseDate: 'Read as a date',
  LookupCode: 'Look up by code',
  Digits: 'Digits only',
};

export const DIRECTION_LABELS: Record<DataDirection, string> = { Inbound: 'Inbound', Outbound: 'Outbound' };

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  FileUpload: 'File upload',
  Sftp: 'Secure file transfer',
  Api: 'API',
  IdentityProvider: 'Identity provider',
};

const nameRule = (missing: string) =>
  z
    .string()
    .trim()
    .min(1, missing)
    .max(MAPPING_FIELD_MAX, `Use up to ${String(MAPPING_FIELD_MAX)} characters.`)
    .regex(TARGET_NAME_PATTERN, 'Use letters and digits, starting with a capital letter, such as DateOfBirth.');

export const mappingRowSchema = z.object({
  id: z.string().nullable(),
  sourceField: z
    .string()
    .trim()
    .min(1, 'Enter the source field.')
    .max(MAPPING_FIELD_MAX, `Use up to ${String(MAPPING_FIELD_MAX)} characters.`)
    .regex(SOURCE_FIELD_PATTERN, 'Use letters, digits, spaces, dots, dashes or underscores.'),
  targetEntity: nameRule('Enter the target entity, such as Student.'),
  targetField: nameRule('Enter the target field, such as Sasid.'),
  transform: z.enum(TRANSFORMS),
  isRequired: z.boolean(),
});

export const mappingsFormSchema = z
  .object({
    mappings: z
      .array(mappingRowSchema)
      .min(1, 'Add at least one field mapping.')
      .max(MAPPINGS_MAX, `A data source can have at most ${String(MAPPINGS_MAX)} field mappings.`),
  })
  .superRefine((form, context) => {
    // Source fields are unique, case ignored, as the API checks.
    const seen = new Set<string>();
    form.mappings.forEach((mapping, index) => {
      const key = mapping.sourceField.trim().toLowerCase();
      if (key.length === 0) return;
      if (seen.has(key)) {
        context.addIssue({ code: 'custom', path: ['mappings', index, 'sourceField'], message: 'This source field is already mapped.' });
      }
      seen.add(key);
    });
  });

export type MappingRow = z.infer<typeof mappingRowSchema>;
export type MappingsForm = z.infer<typeof mappingsFormSchema>;

/** The form's starting rows, in the saved order. */
export const mappingsFormValues = (mappings: readonly FieldMappingDto[]): MappingsForm => ({
  mappings: [...mappings]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ id, sourceField, targetEntity, targetField, transform, isRequired }) => ({
      id,
      sourceField,
      targetEntity,
      targetField,
      transform,
      isRequired,
    })),
});

export const emptyMapping = (): MappingRow => ({
  id: null,
  sourceField: '',
  targetEntity: '',
  targetField: '',
  transform: 'None',
  isRequired: false,
});

/** The rows as the API saves them: the order on screen is the order saved, numbered from 1. */
export const toMappingDtos = (form: MappingsForm): FieldMappingDto[] =>
  form.mappings.map((mapping, index) => ({
    ...mapping,
    sourceField: mapping.sourceField.trim(),
    targetEntity: mapping.targetEntity.trim(),
    targetField: mapping.targetField.trim(),
    sortOrder: index + 1,
  }));

const MAPPING_KEYS = ['sourceField', 'targetEntity', 'targetField', 'transform', 'isRequired'] as const;
export type MappingFieldPath = `mappings.${number}.${(typeof MAPPING_KEYS)[number]}`;

/** The form field of an API error key (`mappings[3].sourceField` is `mappings.3.sourceField`); undefined when not a box. */
export function formFieldFor(apiKey: string): MappingFieldPath | undefined {
  const match = /^mappings\[(\d+)\]\.([A-Za-z]+)$/.exec(apiKey);
  if (!match) return undefined;
  const [, index, field] = match;
  return (MAPPING_KEYS as readonly string[]).includes(field ?? '') ? (`mappings.${index ?? '0'}.${field ?? ''}` as MappingFieldPath) : undefined;
}

