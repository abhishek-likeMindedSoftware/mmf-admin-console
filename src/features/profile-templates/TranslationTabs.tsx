import type { TranslationLanguage } from '@mmf/shared';
import { type ReactNode, useId, useState } from 'react';
import { translationLanguages } from './translations';

export interface TranslationTabsProps {
  /** True when the language has no wording yet (shown as "Missing"; the portal falls back to English). */
  isMissing: (language: TranslationLanguage) => boolean;
  children: (language: TranslationLanguage) => ReactNode;
}

/** One tab per language for the wording people see in the portal. Every language's fields stay mounted. */
export function TranslationTabs({ isMissing, children }: TranslationTabsProps) {
  const [active, setActive] = useState<TranslationLanguage>('es');
  const id = useId();
  return (
    <div className="mb-3">
      <p className="form-text mt-0">Leave a language empty to show English.</p>
      <div className="nav nav-tabs mb-3" role="tablist" aria-label="Language">
        {translationLanguages.map((language) => (
          <button
            key={language.value}
            id={`${id}-${language.value}-tab`}
            type="button"
            role="tab"
            className={`nav-link ${active === language.value ? 'active' : ''}`}
            aria-selected={active === language.value}
            aria-controls={`${id}-${language.value}`}
            onClick={() => setActive(language.value)}
          >
            {language.label}
            {isMissing(language.value) && <span className="badge text-bg-light ms-2">Missing</span>}
          </button>
        ))}
      </div>
      {translationLanguages.map((language) => (
        <div
          key={language.value}
          id={`${id}-${language.value}`}
          role="tabpanel"
          aria-labelledby={`${id}-${language.value}-tab`}
          hidden={active !== language.value}
        >
          {children(language.value)}
        </div>
      ))}
    </div>
  );
}
