import { Navigate, useParams } from 'react-router';
import { paths } from '@/app/paths';
import { ReferenceSetView } from '@/features/reference/ReferenceSetPage';
import type { ReferenceSetConfig } from '@/features/reference/referenceSets';
import { isRuleSet, ruleConfigs } from './ruleSets';

const CONTENT_RULES = { label: 'Content & Rules', to: paths.contentRules };

/**
 * `/rules/field-policies`, `/rules/identity-questions` and `/rules/task-templates` (DHE_CONSOLE_PLAN.md section 11, C8):
 * the grid with an edit panel per row, for Program Administrators. The sets run on the reference data engine.
 */
export function RulesSetPage() {
  const { page } = useParams();
  if (!isRuleSet(page)) return <Navigate to={paths.contentRules} replace />;
  // The key gives each set its own grid and form state.
  return (
    <ReferenceSetView
      key={page}
      config={ruleConfigs[page] as unknown as ReferenceSetConfig<{ id: string }>}
      parent={CONTENT_RULES}
      editPermission="rules.manage"
    />
  );
}
