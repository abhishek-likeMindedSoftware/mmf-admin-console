import { screen, within } from '@testing-library/react';
import { renderApp, signedInAs } from '@/test/renderApp';

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const REASON = 'Collecting this for the Fall 2027 term';

describe('Profile templates', () => {
  it('lets the Super Admin build a template with a new section and question, then publish it', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/profile-templates');
    await heading('Profile Templates');

    await user.click(screen.getByRole('button', { name: 'New template' }));
    let panel = await screen.findByRole('dialog', { name: 'New template' });
    await user.type(within(panel).getByLabelText('Name'), 'Worcester State claim');
    await user.selectOptions(within(panel).getByLabelText('Purpose'), 'ClaimQuestions');
    await user.selectOptions(within(panel).getByLabelText('College'), 'WSU');
    expect(within(panel).getByLabelText(/^Code/)).toHaveValue('worcester_state_claim');
    await user.click(within(panel).getByRole('button', { name: 'Create template' }));
    await heading('Worcester State claim');

    // An empty draft cannot publish.
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    panel = await screen.findByRole('dialog', { name: /^Publish/ });
    expect(await within(panel).findByText('Add at least one section.')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Publish' })).toBeDisabled();
    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));

    await user.click(screen.getByRole('button', { name: 'Add section' }));
    panel = await screen.findByRole('dialog', { name: 'Add section' });
    await user.click(within(panel).getByLabelText('A new section'));
    await user.type(within(panel).getByLabelText('Title'), 'Housing');
    await user.type(within(panel).getByLabelText('Reason for the change'), REASON);
    await user.click(within(panel).getByRole('button', { name: 'Add section' }));
    expect(await screen.findByRole('heading', { name: 'Housing' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add question' }));
    panel = await screen.findByRole('dialog', { name: 'Add a question to Housing' });
    await user.click(within(panel).getByLabelText('A new question'));
    await user.type(within(panel).getByLabelText('Question'), 'Do you plan to live on campus?');
    await user.selectOptions(within(panel).getByLabelText('Answer type'), 'YesNo');
    await user.click(within(panel).getByLabelText('Required in this section'));
    await user.type(within(panel).getByLabelText('Reason for the change'), REASON);
    await user.click(within(panel).getByRole('button', { name: 'Add question' }));
    expect(await screen.findByText('Do you plan to live on campus?')).toBeInTheDocument();
    expect(screen.getByText('do_you_plan_to_live_on_campus')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publish' }));
    panel = await screen.findByRole('dialog', { name: /^Publish/ });
    expect(await within(panel).findByText(/Students and guardians see this version/)).toBeInTheDocument();
    await user.type(within(panel).getByLabelText('Reason for the change'), REASON);
    await user.click(within(panel).getByRole('button', { name: 'Publish' }));
    expect(await screen.findByText(/This version is live/)).toBeInTheDocument();
  });

  it('publishes the student_profile v2 draft and retires v1', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/profile-templates/pt-student-2');
    await heading('Student profile');
    expect(await screen.findByRole('heading', { name: 'Identity' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publish' }));
    const panel = await screen.findByRole('dialog', { name: 'Publish Student profile v2' });
    await within(panel).findByText(/Students and guardians see this version/);
    await user.type(within(panel).getByLabelText('Reason for the change'), 'Career plans approved for Fall 2027');
    await user.click(within(panel).getByRole('button', { name: 'Publish' }));
    await screen.findByText(/This version is live/);

    await user.click(screen.getByRole('link', { name: 'Versions' }));
    const row = (await screen.findByRole('link', { name: 'Version 1' })).closest('tr');
    expect(row && within(row).getByText('Retired')).toBeInTheDocument();
  });

  it('shows templates read only to an Operations Analyst', async () => {
    signedInAs('luis.ortega@example.org');
    renderApp('/profile-templates/pt-student-2');
    await heading('Student profile');
    expect(await screen.findByRole('heading', { name: 'Identity' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add section' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
  });

  it('shows an institution user only their own college claim questions', async () => {
    signedInAs('dana.kim@example.org');
    renderApp('/profile-templates');
    await heading('Profile Templates');
    expect(await screen.findByText('No templates match')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New template' })).not.toBeInTheDocument();
  });
});
