import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ProfileFormDto, ProfileQuestionDto } from '../api/console-types';
import { DynamicForm } from './DynamicForm';

const TODAY = '2027-03-14';

const q = (key: string, label: string, fieldType: ProfileQuestionDto['fieldType'], extra: Partial<ProfileQuestionDto> = {}): ProfileQuestionDto => ({
  key,
  label,
  helpText: null,
  placeholder: null,
  fieldType,
  choices: null,
  config: {},
  valueKey: key,
  referenceKey: null,
  answeredAt: null,
  isRequired: false,
  rules: null,
  boundField: null,
  sourceLabel: null,
  editable: true,
  requiresReview: false,
  value: null,
  displayValue: null,
  pendingCorrection: null,
  ...extra,
});

const form = (questions: ProfileQuestionDto[]): ProfileFormDto => ({
  templateCode: 'student_profile',
  templateVersion: 2,
  title: 'Student profile',
  readOnly: false,
  facts: { 'student.fullName': 'Maya Santos', 'student.highSchool': 'Lawrence High School' },
  completenessPercent: 0,
  missingRequired: [],
  sections: [
    {
      key: 'household_and_plans',
      title: 'Household and plans',
      description: null,
      rules: null,
      isRepeatable: false,
      minEntries: null,
      maxEntries: null,
      questions,
      entries: null,
      subSections: [],
    },
  ],
});

const PRIORITIES = [
  { code: 'COST', label: 'Cost' },
  { code: 'DISTANCE', label: 'Distance from home' },
  { code: 'HOUSING', label: 'Housing' },
];

function renderForm(questions: ProfileQuestionDto[], props: Partial<Parameters<typeof DynamicForm>[0]> = {}) {
  const user = userEvent.setup();
  render(<DynamicForm form={form(questions)} sandbox today={TODAY} {...props} />);
  return { user };
}

describe('DynamicForm question types', () => {
  it('works out a calculation live from the answers it reads', async () => {
    const { user } = renderForm([
      q('household_size', 'How many people live in your household?', 'Number', { config: { min: 1, max: 20 } }),
      q('household_income', 'Yearly household income', 'Currency', { config: { min: 0 } }),
      q('income_per_person', 'Income per person', 'Calculation', {
        config: {
          expression: 'if({household_size} > 0, {household_income} / {household_size}, null)',
          resultType: 'currency',
        },
      }),
    ]);
    expect(screen.getByText('Not enough answers yet')).toBeInTheDocument();
    await user.type(screen.getByLabelText('How many people live in your household?'), '4');
    await user.type(screen.getByLabelText('Yearly household income'), '62000');
    expect(screen.getByText('$15,500')).toBeInTheDocument();
  });

  it('shows errors once focus leaves the question, not while typing', async () => {
    const { user } = renderForm([
      q('household_size', 'How many people live in your household?', 'Number', { config: { min: 1, max: 20 } }),
      q('home_address', 'Home address', 'Address', { isRequired: true }),
    ]);
    const size = screen.getByLabelText('How many people live in your household?');
    await user.type(size, '25');
    expect(screen.queryByText('Enter 20 or less.')).not.toBeInTheDocument();
    await user.click(document.body);
    expect(await screen.findByText('Enter 20 or less.')).toBeInTheDocument();
    expect(size).toHaveAttribute('aria-invalid', 'true');

    const address = screen.getByRole('group', { name: /Home address/ });
    await user.type(within(address).getByLabelText('Street address'), '12 Main St');
    // Moving between the parts of the address is not leaving it.
    await user.click(within(address).getByLabelText('City or town'));
    expect(screen.queryByText('Enter the city or town.')).not.toBeInTheDocument();
    await user.click(document.body);
    expect(await screen.findByText('Enter the city or town.')).toBeInTheDocument();
    expect(screen.getByText('Pick a state.')).toBeInTheDocument();
    expect(screen.getByText('Enter a ZIP code like 01841 or 01841-1234.')).toBeInTheDocument();
  });

  it('ranks choices with buttons and announces each move', async () => {
    const { user } = renderForm([
      q('college_priorities', 'What matters most?', 'Ranking', { choices: PRIORITIES, config: { maxItems: 2 } }),
    ]);
    await user.click(screen.getByRole('button', { name: 'Cost' }));
    await user.click(screen.getByRole('button', { name: 'Housing' }));
    // Two is the most that can be ranked.
    expect(screen.getByRole('button', { name: 'Distance from home' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move Housing up' }));
    const ranking = within(screen.getByRole('list', { name: 'Your ranking' }));
    expect(ranking.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Housing'),
      expect.stringContaining('Cost'),
    ]);
    expect(screen.getByText('Housing moved to number 1.')).toBeInTheDocument();
  });

  it('edits one answer from a question and its Reference', async () => {
    const { user } = renderForm([
      q('wants_text_updates', 'Send me text message updates', 'Toggle'),
      q('updates_confirm', 'Confirm text updates', 'Toggle', {
        valueKey: 'wants_text_updates',
        referenceKey: 'wants_text_updates',
      }),
    ]);
    const original = screen.getByRole('switch', { name: 'Send me text message updates' });
    const reference = screen.getByRole('switch', { name: 'Confirm text updates' });
    expect(original).not.toBeChecked();
    await user.click(reference);
    expect(original).toBeChecked();
  });

  it('shows record values, staff-only questions, matrices and signatures', async () => {
    const { user } = renderForm([
      q('high_school_display', 'Your high school', 'Display', { config: { source: 'student.highSchool' } }),
      q('dhe_outreach_notes', 'DHE outreach notes', 'Hidden'),
      q('weekly_availability', 'When can you attend?', 'Matrix', {
        config: {
          rows: [
            { code: 'weekdays', label: 'Weekdays' },
            { code: 'weekends', label: 'Weekends' },
          ],
          columns: [
            { code: 'morning', label: 'Morning' },
            { code: 'evening', label: 'Evening' },
          ],
          lockedCells: ['weekends:evening'],
        },
      }),
      q('profile_signature', 'Your signature', 'Signature', {
        config: { statement: 'I confirm the information is true.', matchFact: 'student.fullName' },
      }),
    ]);
    expect(screen.getByText('Lawrence High School')).toBeInTheDocument();
    expect(screen.getByText('Hidden from students')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Weekends, Evening (not available)' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Weekdays, Morning' }));
    expect(screen.getByRole('checkbox', { name: 'Weekdays, Morning' })).toBeChecked();

    expect(screen.getByText('I confirm the information is true.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Your signature'), 'M Santos');
    await user.click(document.body);
    expect(await screen.findByText('Type your full name exactly as it is on your record.')).toBeInTheDocument();
  });

  it("shows the server's errors at once and reports every change", async () => {
    const changes: unknown[] = [];
    const { user } = renderForm([q('high_school_gpa', 'High school GPA', 'Decimal', { config: { max: 5 } })], {
      serverErrors: [{ sectionKey: 'household_and_plans', entryId: null, questionKey: 'high_school_gpa', codes: ['max'] }],
      onValuesChange: (state) => changes.push(state.values.high_school_gpa),
    });
    expect(screen.getByText('Enter 5 or less.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('High school GPA'), '3');
    expect(changes.at(-1)).toBe(3);
  });
});
