import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckboxField,
  EditOffcanvas,
  FormAlert,
  type ProfileConditionGroup,
  type ProfileRuleOp,
  type ProfileRuleSet,
  type ProfileSectionAdminDto,
  ReasonField,
  useErrorMessage,
} from '@mmf/shared';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useUpdateProfileSectionMutation } from '@/api/profileTemplatesApi';
import { type FactOption, noValueOps, opLabels, opsFor } from './ruleFacts';
import { type ReasonForm, reasonFormSchema } from './schemas';

const FORM_ID = 'rule-form';

interface DraftCondition {
  id: number;
  fact: string;
  op: ProfileRuleOp;
  value?: unknown;
}

interface DraftGroup {
  enabled: boolean;
  match: 'all' | 'any';
  conditions: DraftCondition[];
}

let nextId = 1;

const toDraft = (group: ProfileConditionGroup | undefined): DraftGroup => ({
  enabled: !!group,
  match: group?.match ?? 'all',
  conditions: (group?.conditions ?? []).map((condition) => ({ id: nextId++, ...condition })),
});

const fromDraft = (group: DraftGroup): ProfileConditionGroup | undefined =>
  group.enabled
    ? {
        match: group.match,
        conditions: group.conditions.map(({ fact, op, value }) =>
          noValueOps.includes(op) ? { fact, op } : { fact, op, value },
        ),
      }
    : undefined;

/** A condition is complete when it names a fact and, for operators that compare, has a value of the right kind. */
function conditionProblem(condition: DraftCondition, facts: FactOption[]): string | null {
  const fact = facts.find((item) => item.fact === condition.fact);
  if (!fact) return 'Choose what to check. A rule can only use questions placed earlier.';
  if (noValueOps.includes(condition.op)) return null;
  if (condition.op === 'in') {
    return Array.isArray(condition.value) && condition.value.length > 0 ? null : 'Choose or enter at least one value.';
  }
  if (fact.kind === 'number') return typeof condition.value === 'number' ? null : 'Enter a number.';
  return typeof condition.value === 'string' && condition.value.trim() ? null : 'Choose or enter a value.';
}

function ValueInput({
  condition,
  fact,
  onChange,
}: {
  condition: DraftCondition;
  fact: FactOption | undefined;
  onChange: (value: unknown) => void;
}) {
  const id = useId();
  if (!fact || noValueOps.includes(condition.op)) return null;
  const label = (
    <label htmlFor={id} className="visually-hidden">
      Value
    </label>
  );

  if (condition.op === 'in' && fact.choices) {
    const picked = Array.isArray(condition.value) ? (condition.value as string[]) : [];
    return (
      <fieldset className="col-12">
        <legend className="visually-hidden">Values</legend>
        {fact.choices.map((choice) => (
          <div key={choice.code} className="form-check form-check-inline">
            <input
              id={`${id}-${choice.code}`}
              type="checkbox"
              className="form-check-input"
              checked={picked.includes(choice.code)}
              onChange={(event) =>
                onChange(
                  event.target.checked ? [...picked, choice.code] : picked.filter((code) => code !== choice.code),
                )
              }
            />
            <label htmlFor={`${id}-${choice.code}`} className="form-check-label">
              {choice.label}
            </label>
          </div>
        ))}
      </fieldset>
    );
  }
  if (condition.op === 'in') {
    return (
      <div className="col-12">
        {label}
        <input
          id={id}
          className="form-control"
          placeholder="Values separated by commas"
          value={Array.isArray(condition.value) ? (condition.value as string[]).join(', ') : ''}
          onChange={(event) =>
            onChange(
              event.target.value
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean),
            )
          }
        />
      </div>
    );
  }
  if (fact.choices) {
    return (
      <div className="col-12 col-md-4">
        {label}
        <select
          id={id}
          className="form-select"
          value={typeof condition.value === 'string' ? condition.value : ''}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Choose a value</option>
          {fact.choices.map((choice) => (
            <option key={choice.code} value={choice.code}>
              {choice.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
  return (
    <div className="col-12 col-md-4">
      {label}
      <input
        id={id}
        className="form-control"
        type={fact.kind === 'number' ? 'number' : 'text'}
        value={
          typeof condition.value === 'number' || typeof condition.value === 'string' ? String(condition.value) : ''
        }
        onChange={(event) =>
          onChange(
            fact.kind === 'number'
              ? event.target.value === ''
                ? undefined
                : Number(event.target.value)
              : event.target.value,
          )
        }
      />
    </div>
  );
}

function GroupEditor({
  title,
  toggleLabel,
  group,
  facts,
  showProblems,
  onChange,
}: {
  title: string;
  toggleLabel: string;
  group: DraftGroup;
  facts: FactOption[];
  showProblems: boolean;
  onChange: (group: DraftGroup) => void;
}) {
  const id = useId();
  const update = (conditionId: number, change: Partial<DraftCondition>) =>
    onChange({
      ...group,
      conditions: group.conditions.map((condition) =>
        condition.id === conditionId ? { ...condition, ...change } : condition,
      ),
    });
  const addCondition = () => {
    const first = facts[0];
    if (!first) return;
    onChange({
      ...group,
      conditions: [
        ...group.conditions,
        { id: nextId++, fact: first.fact, op: opsFor[first.kind][0] ?? 'isFilled', value: undefined },
      ],
    });
  };

  return (
    <fieldset className="border rounded p-3 mb-3">
      <legend className="float-none w-auto px-2 fs-6 fw-semibold mb-0">{title}</legend>
      <CheckboxField
        label={toggleLabel}
        checked={group.enabled}
        onChange={(event) =>
          onChange({
            ...group,
            enabled: event.target.checked,
            conditions:
              event.target.checked && group.conditions.length === 0 && facts[0]
                ? [{ id: nextId++, fact: facts[0].fact, op: opsFor[facts[0].kind][0] ?? 'isFilled', value: undefined }]
                : group.conditions,
          })
        }
      />
      {group.enabled && (
        <>
          <div className="mb-3">
            <label htmlFor={`${id}-match`} className="form-label fw-semibold">
              When
            </label>
            <select
              id={`${id}-match`}
              className="form-select"
              value={group.match}
              onChange={(event) => onChange({ ...group, match: event.target.value as 'all' | 'any' })}
            >
              <option value="all">All of these are true</option>
              <option value="any">Any of these is true</option>
            </select>
          </div>
          <ol className="list-unstyled d-grid gap-3 mb-3">
            {group.conditions.map((condition, index) => {
              const fact = facts.find((item) => item.fact === condition.fact);
              const ops = fact ? opsFor[fact.kind] : opsFor.presence;
              const problem = showProblems ? conditionProblem(condition, facts) : null;
              return (
                <li
                  key={condition.id}
                  className="row g-2 align-items-start"
                  aria-label={`Condition ${String(index + 1)}`}
                >
                  <div className="col-12 col-md-5">
                    <label htmlFor={`${id}-fact-${String(condition.id)}`} className="visually-hidden">
                      Condition {index + 1}: what to check
                    </label>
                    <select
                      id={`${id}-fact-${String(condition.id)}`}
                      className={`form-select ${problem ? 'is-invalid' : ''}`}
                      value={fact ? condition.fact : ''}
                      onChange={(event) => {
                        const next = facts.find((item) => item.fact === event.target.value);
                        update(condition.id, {
                          fact: event.target.value,
                          op: next ? (opsFor[next.kind][0] ?? 'isFilled') : condition.op,
                          value: undefined,
                        });
                      }}
                    >
                      {!fact && <option value="">Choose what to check</option>}
                      {facts.map((item) => (
                        <option key={item.fact} value={item.fact}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-3">
                    <label htmlFor={`${id}-op-${String(condition.id)}`} className="visually-hidden">
                      Condition {index + 1}: comparison
                    </label>
                    <select
                      id={`${id}-op-${String(condition.id)}`}
                      className="form-select"
                      value={condition.op}
                      onChange={(event) =>
                        update(condition.id, { op: event.target.value as ProfileRuleOp, value: undefined })
                      }
                    >
                      {ops.map((op) => (
                        <option key={op} value={op}>
                          {opLabels[op]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <ValueInput condition={condition} fact={fact} onChange={(value) => update(condition.id, { value })} />
                  <div className="col-auto">
                    <button
                      type="button"
                      className="btn btn-link text-danger mmf-icon-button"
                      aria-label={`Remove condition ${String(index + 1)}`}
                      onClick={() =>
                        onChange({
                          ...group,
                          conditions: group.conditions.filter((other) => other.id !== condition.id),
                        })
                      }
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </div>
                  {problem && <div className="col-12 invalid-feedback d-block mt-0">{problem}</div>}
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={addCondition}
            disabled={facts.length === 0}
          >
            Add a condition
          </button>
        </>
      )}
    </fieldset>
  );
}

export interface RuleOffcanvasProps {
  section: ProfileSectionAdminDto;
  /** The placed question whose rules to edit; null edits the section's show rule. */
  questionId: string | null;
  /** What the rule may check: questions placed earlier, then facts about the student and claim. */
  facts: FactOption[];
  /** The question's wording, for the title. */
  targetLabel: string;
  onClose: () => void;
}

/** RuleEditor (plan section 11): show and require rules as rows of what to check, a comparison and a value. */
export function RuleOffcanvas({ section, questionId, facts, targetLabel, onClose }: RuleOffcanvasProps) {
  const placement = questionId ? section.questions.find((item) => item.questionId === questionId) : undefined;
  const current: ProfileRuleSet | null = questionId ? (placement?.rules ?? null) : section.rules;
  const [show, setShow] = useState(() => toDraft(current?.showWhen));
  const [require, setRequire] = useState(() => toDraft(current?.requireWhen));
  const [showProblems, setShowProblems] = useState(false);
  const [updateSection, saved] = useUpdateProfileSectionMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: '' } });

  const groups = questionId ? [show, require] : [show];
  const problems = groups.some(
    (group) =>
      group.enabled &&
      (group.conditions.length === 0 || group.conditions.some((item) => conditionProblem(item, facts))),
  );

  const onSave = handleSubmit(async ({ reason }) => {
    setShowProblems(true);
    if (problems) return;
    const showWhen = fromDraft(show);
    const requireWhen = questionId ? fromDraft(require) : undefined;
    const rules: ProfileRuleSet | null =
      showWhen || requireWhen ? { ...(showWhen && { showWhen }), ...(requireWhen && { requireWhen }) } : null;
    const { id, subSectionIds: _sub, usedInTemplates: _used, ...item } = section;
    const body = questionId
      ? {
          ...item,
          questions: item.questions.map((other) => (other.questionId === questionId ? { ...other, rules } : other)),
        }
      : { ...item, rules };
    const response = await updateSection({ id, body: { item: body, reason } });
    if (!('error' in response)) onClose();
  });

  return (
    <EditOffcanvas
      open
      title={`Rules for ${targetLabel}`}
      onClose={onClose}
      width={720}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={saved.isLoading}
            aria-busy={saved.isLoading}
          >
            Save rules
          </button>
        </>
      }
    >
      <p className="text-secondary">
        A rule can check questions placed earlier in the form and facts about the student. A hidden question is never
        required, and its answer is kept.
      </p>
      {facts.length === 0 && (
        <p className="alert alert-info">Nothing comes before this yet, so there is nothing to check.</p>
      )}
      <FormAlert message={saved.error ? messageFor(saved.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSave(event)}>
        <GroupEditor
          title="When to show it"
          toggleLabel={questionId ? 'Only show this question when…' : 'Only show this section when…'}
          group={show}
          facts={facts}
          showProblems={showProblems}
          onChange={setShow}
        />
        {questionId && (
          <GroupEditor
            title="When it is required"
            toggleLabel="Also make it required when…"
            group={require}
            facts={facts}
            showProblems={showProblems}
            onChange={setRequire}
          />
        )}
        {showProblems && problems && (
          <p className="text-danger" role="alert">
            Finish or remove the incomplete conditions.
          </p>
        )}
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
