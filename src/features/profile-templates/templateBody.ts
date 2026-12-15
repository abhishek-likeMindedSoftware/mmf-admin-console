import type { ProfileTemplateDetailDto, SaveProfileTemplateRequest } from '@mmf/shared';

/** The save request for a draft with its details unchanged and these top-level sections, in order. */
export const templateBody = (template: ProfileTemplateDetailDto, sectionIds: string[]): SaveProfileTemplateRequest => ({
  code: template.code,
  name: template.name,
  description: template.description,
  purpose: template.purpose,
  audience: template.audience,
  termCode: template.termCode,
  institutionCode: template.institutionCode,
  sectionIds,
});

/** The draft's top-level section ids, in order. */
export const placedSectionIds = (template: ProfileTemplateDetailDto) =>
  [...template.sections].sort((a, b) => a.sortOrder - b.sortOrder).map((placement) => placement.sectionId);

/** Moves the item at `index` one place up (-1) or down (+1); returns a new array. */
export function move<T>(items: readonly T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (target < 0 || target >= items.length) return [...items];
  const next = [...items];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}
