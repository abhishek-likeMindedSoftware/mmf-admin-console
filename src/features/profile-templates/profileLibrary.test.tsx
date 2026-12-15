import { screen, within } from '@testing-library/react';
import { renderApp, signedInAs } from '@/test/renderApp';

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const REASON = 'Only ask when it applies to the student';

describe('Profile template rules, preview, history and library', () => {
  it('adds a show rule to a question with the rule editor', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/profile-templates/pt-student-2');
    await heading('Student profile');
    await user.click(await screen.findByRole('button', { name: /^About you/ }));

    await user.click(await screen.findByRole('button', { name: 'Rules for What support would help you in college?' }));
    const panel = await screen.findByRole('dialog', { name: /^Rules for What support/ });
    await user.click(within(panel).getByLabelText('Only show this question when…'));
    await user.selectOptions(within(panel).getByLabelText('Condition 1: what to check'), 'answer:first_generation');
    expect(within(panel).getByLabelText('Condition 1: comparison')).toHaveValue('isTrue');
    // Only questions placed earlier can be checked.
    expect(
      within(panel).queryByRole('option', { name: 'Which career area interests you most?' }),
    ).not.toBeInTheDocument();
    await user.type(within(panel).getByLabelText('Reason for the change'), REASON);
    await user.click(within(panel).getByRole('button', { name: 'Save rules' }));

    expect(await screen.findByText(/has a rule/)).toBeInTheDocument();
  });

  it('previews a template with a student and in Spanish, running rules live', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/profile-templates/pt-student-1/preview');
    await heading('Student profile');

    await user.type(await screen.findByLabelText("Fill with a student's answers"), 'Maya');
    await user.click(await screen.findByRole('button', { name: /Maya Santos/ }));
    expect(await screen.findByDisplayValue('Lawrence High School')).toBeDisabled();
    expect(screen.getByDisplayValue('Northern Essex CC')).toBeInTheDocument();

    // Answering No hides the repeating siblings section.
    const siblings = screen.getByRole('group', { name: /brothers or sisters in college now/ });
    await user.click(within(siblings).getByLabelText('No'));
    expect(screen.queryByDisplayValue('Northern Essex CC')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Language'), 'es');
    expect(await screen.findByRole('heading', { name: 'Sobre ti' })).toBeInTheDocument();
  });

  it('records publishing in the History tab', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/profile-templates/pt-student-2');
    await heading('Student profile');
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    const panel = await screen.findByRole('dialog', { name: 'Publish Student profile v2' });
    await within(panel).findByText(/Students and guardians see this version/);
    await user.type(within(panel).getByLabelText('Reason for the change'), 'Career plans approved for Fall 2027');
    await user.click(within(panel).getByRole('button', { name: 'Publish' }));
    await screen.findByText(/This version is live/);

    await user.click(screen.getByRole('link', { name: 'History' }));
    expect(await screen.findAllByText('Career plans approved for Fall 2027')).toHaveLength(2);
    expect(screen.getAllByText('Published').length).toBeGreaterThan(0);
  });

  it('adds a question to the Question Bank and locks answered questions', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/profile-questions');
    await heading('Question Bank');

    await user.click(await screen.findByRole('button', { name: 'Edit first_generation' }));
    let panel = await screen.findByRole('dialog', { name: 'Edit first_generation' });
    expect(within(panel).getByText(/so its key, answer type and choices are locked/)).toBeInTheDocument();
    expect(within(panel).getByLabelText(/^Key/)).toHaveAttribute('readonly');
    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));

    await user.click(screen.getByRole('button', { name: 'Add question' }));
    panel = await screen.findByRole('dialog', { name: 'Add question' });
    await user.type(within(panel).getByLabelText('Question'), 'How many people live in your home?');
    await user.selectOptions(within(panel).getByLabelText('Answer type'), 'Number');
    await user.click(within(panel).getByRole('tab', { name: /Spanish/ }));
    await user.type(within(panel).getByLabelText('Question (Spanish)'), '¿Cuántas personas viven en tu casa?');
    await user.type(within(panel).getByLabelText('Reason for the change'), 'Needed for the housing report');
    await user.click(within(panel).getByRole('button', { name: 'Add question' }));

    expect(await screen.findByText('how_many_people_live_in_your_home')).toBeInTheDocument();
  });

  it('shows the Section Library read only to an Operations Analyst', async () => {
    signedInAs('luis.ortega@example.org');
    const { user } = renderApp('/profile-sections');
    await heading('Section Library');
    await user.click(await screen.findByRole('button', { name: /^Questions from UMass Lowell/ }));
    expect(await screen.findByText('Which orientation session will you attend?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'umass_lowell_claim v1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add section' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit section' })).not.toBeInTheDocument();
  });
});
