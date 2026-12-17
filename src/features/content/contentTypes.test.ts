import type { ContentDetailDto } from '@mmf/shared';
import {
  BODY_MAX,
  contentFormValues,
  contentSchema,
  insertMergeField,
  isContentType,
  previewDocument,
  toUpdateRequest,
} from './contentTypes';

const item: ContentDetailDto = {
  id: 'c1',
  key: 'claim_next_steps',
  language: 'en',
  version: 2,
  status: 'Draft',
  title: 'What happens next',
  publishedAt: null,
  publishedBy: null,
  updatedAt: '2027-03-14T15:22:08Z',
  format: 'markdown',
  body: 'We send your claim to {{institution}}.',
  subject: null,
  page: 'claim',
  isRequired: null,
  sortOrder: null,
  appliesTo: null,
  under18Only: null,
  mergeFields: ['institution'],
  otherLanguages: [],
  actions: [],
};

describe('content types', () => {
  it('knows the four types', () => {
    expect(isContentType('blocks')).toBe(true);
    expect(isContentType('email-templates')).toBe(true);
    expect(isContentType('toString')).toBe(false);
    expect(isContentType(undefined)).toBe(false);
  });
});

describe('content form', () => {
  it('checks each type the way the API does', () => {
    const values = contentFormValues(item);
    expect(contentSchema('blocks').safeParse(values).success).toBe(true);
    expect(contentSchema('blocks').safeParse({ ...values, page: ' ' }).success).toBe(false);
    expect(contentSchema('blocks').safeParse({ ...values, body: 'x'.repeat(BODY_MAX + 1) }).success).toBe(false);
    expect(contentSchema('email-templates').safeParse(values).success).toBe(false);
    expect(contentSchema('email-templates').safeParse({ ...values, subject: 'Hello' }).success).toBe(true);
    expect(contentSchema('consents').safeParse(values).success).toBe(false);
    expect(contentSchema('consents').safeParse({ ...values, appliesTo: 'Guardian' }).success).toBe(true);
    expect(contentSchema('acknowledgments').safeParse({ ...values, page: '' }).success).toBe(true);
    expect(contentSchema('acknowledgments').safeParse({ ...values, sortOrder: '3' }).success).toBe(true);
    expect(contentSchema('acknowledgments').safeParse({ ...values, sortOrder: '-1' }).success).toBe(false);
    expect(contentSchema('acknowledgments').safeParse({ ...values, sortOrder: '1001' }).success).toBe(false);
    expect(contentSchema('acknowledgments').safeParse({ ...values, sortOrder: '1.5' }).success).toBe(false);
    expect(contentSchema('acknowledgments').safeParse({ ...values, sortOrder: 'x' }).success).toBe(false);
  });

  it('sends only the fields the type has', () => {
    const values = { ...contentFormValues(item), body: ' Text ', subject: 'Hi', appliesTo: 'Student' as const };
    expect(toUpdateRequest('blocks', values)).toEqual({ body: 'Text', title: 'What happens next', page: 'claim' });
    expect(toUpdateRequest('email-templates', values)).toEqual({ body: 'Text', subject: 'Hi' });
    expect(toUpdateRequest('acknowledgments', values)).toEqual({ body: 'Text', isRequired: true });
    expect(toUpdateRequest('acknowledgments', { ...values, sortOrder: ' 2 ' })).toEqual({ body: 'Text', isRequired: true, sortOrder: 2 });
    expect(toUpdateRequest('consents', values)).toEqual({ body: 'Text', appliesTo: 'Student', under18Only: false });
  });
});

describe('merge fields and preview', () => {
  it('puts the field in place of the selection', () => {
    expect(insertMergeField('Hi there', 'preferred_name', 3, 8)).toEqual({ text: 'Hi {{preferred_name}}', cursor: 21 });
    expect(insertMergeField('Hi', 'term', 99, 99)).toEqual({ text: 'Hi{{term}}', cursor: 10 });
  });

  it('wraps the server HTML in a document', () => {
    expect(previewDocument('<p>Hi</p>')).toMatch(/^<!DOCTYPE html>.*<body><p>Hi<\/p><\/body><\/html>$/);
  });
});
