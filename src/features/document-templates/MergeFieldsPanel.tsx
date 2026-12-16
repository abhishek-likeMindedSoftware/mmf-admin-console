import { EmptyState, ErrorState, LoadingPlaceholder, SectionCard, SelectField } from '@mmf/shared';
import { useState } from 'react';
import { useDocumentMergeFieldsQuery } from '@/api/documentTemplatesApi';
import { TEMPLATE_CODES, templateCodeLabel } from './documentTemplateRules';

/** How long "Copied" stays on a Copy button. */
const COPIED_MS = 2000;

/** The allowed `[placeholders]` of a template code, with what each holds and Maya Santos's value, and a Copy button each. */
export function MergeFieldsPanel() {
  const mergeFields = useDocumentMergeFieldsQuery();
  const [code, setCode] = useState<string>(TEMPLATE_CODES[0]?.code ?? '');
  const [copied, setCopied] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const fields = mergeFields.data?.find((item) => item.code === code)?.fields ?? [];

  const copy = async (placeholder: string) => {
    try {
      await navigator.clipboard.writeText(placeholder);
      setCopied(placeholder);
      setAnnouncement(`${placeholder} copied`);
      window.setTimeout(() => setCopied((current) => (current === placeholder ? null : current)), COPIED_MS);
    } catch {
      setCopied(null);
      setAnnouncement(`Copy did not work here. Select ${placeholder} and copy it yourself.`);
    }
  };

  return (
    <SectionCard
      title="Placeholders"
      description="Type these in the Word file exactly as shown, with the square brackets. Samples are Maya Santos's values."
    >
      <SelectField
        label="Template"
        value={code}
        options={TEMPLATE_CODES.map((item) => ({ value: item.code, label: item.label }))}
        onChange={(event) => setCode(event.target.value)}
      />
      <p className={announcement && !copied ? 'small text-danger mb-0' : 'visually-hidden'} aria-live="polite">
        {announcement}
      </p>
      {mergeFields.isLoading ? (
        <LoadingPlaceholder label="Loading placeholders" lines={6} />
      ) : mergeFields.error ? (
        <ErrorState error={mergeFields.error} onRetry={() => void mergeFields.refetch()} />
      ) : fields.length === 0 ? (
        <EmptyState title={`No placeholders for ${templateCodeLabel(code)}`} icon="bi-braces" />
      ) : (
        <ul className="list-unstyled mb-0 d-flex flex-column gap-3">
          {fields.map((field) => (
            <li key={field.placeholder} className="border-bottom pb-3">
              <div className="d-flex align-items-start justify-content-between gap-2">
                <code className="fs-6 text-break">{field.placeholder}</code>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm text-nowrap"
                  aria-label={`Copy ${field.placeholder}`}
                  onClick={() => void copy(field.placeholder)}
                >
                  <i className={`bi ${copied === field.placeholder ? 'bi-check2' : 'bi-clipboard'} me-1`} aria-hidden="true" />
                  {copied === field.placeholder ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="small mb-1">{field.description}</p>
              <p className="small text-secondary mb-0 text-break" style={{ whiteSpace: 'pre-line' }}>
                Sample: {field.sample}
              </p>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
