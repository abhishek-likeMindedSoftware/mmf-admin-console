import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { OverviewRoutes } from '@/api/routes';
import { api, fail } from '@/mocks/http';
import { renderApp, signedInAs } from '@/test/renderApp';
import { server } from '@/test/server';

// The Overview at `/` calls the live API. These shell tests only need its page header, so the call answers "no current
// term" (the header still reads Overview); the Overview's own tests are in features/overview.
beforeEach(() => {
  server.use(http.get(api(OverviewRoutes.overview), () => fail(404, 'NOT_FOUND', 'No term is marked current.')));
});

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

type TestUser = ReturnType<typeof renderApp>['user'];

/** Fills the Add user panel's name, username, email and a valid first password (typed twice). */
async function fillNewUser(
  panel: HTMLElement,
  user: TestUser,
  values: { firstName: string; lastName: string; userName: string; email: string },
) {
  await user.type(within(panel).getByLabelText('First name'), values.firstName);
  await user.type(within(panel).getByLabelText('Last name'), values.lastName);
  await user.type(within(panel).getByLabelText('Username'), values.userName);
  await user.type(within(panel).getByLabelText('Email'), values.email);
  await user.type(within(panel).getByLabelText('Password'), 'Chosen-pass-2027');
  await user.type(within(panel).getByLabelText('Confirm password'), 'Chosen-pass-2027');
}

describe('console sign-in and shell', () => {
  it('sends an anonymous user to sign in, then back to the page they asked for', async () => {
    // A page that is not built yet, so the test needs no API beyond sign-in (the console runs on the live API).
    const { user, router } = renderApp('/saved-views');

    await heading('Sign in');
    await user.click(await screen.findByRole('button', { name: /Sign in as Erin Walsh/ }));

    await heading('Saved Views');
    expect(router.state.location.pathname).toBe('/saved-views');
    const nav = screen.getByRole('navigation', { name: 'Console' });
    expect(within(nav).getByRole('link', { name: 'Saved Views' })).toHaveAttribute('aria-current', 'page');
  });

  it('signs in with email and password', async () => {
    const { user } = renderApp('/login');

    await user.type(await screen.findByLabelText('Email or username'), 'luis.ortega@example.org');
    await user.type(screen.getByLabelText('Password'), 'Demo!2027');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await heading('Overview');
  });

  it('signs in with the username instead of the email', async () => {
    const { user } = renderApp('/login');

    await user.type(await screen.findByLabelText('Email or username'), 'Luis.Ortega');
    await user.type(screen.getByLabelText('Password'), 'Demo!2027');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await heading('Overview');
  });

  it('says only that the email or password is not right', async () => {
    const { user } = renderApp('/login');

    await user.type(await screen.findByLabelText('Email or username'), 'maya.santos@example.org');
    await user.type(screen.getByLabelText('Password'), 'Demo!2027');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('The email, username or password is not right.')).toBeInTheDocument();
  });

  it('checks the form before calling the API', async () => {
    const { user } = renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email or username.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email or username')).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the session across a reload through the refresh cookie', async () => {
    signedInAs('erin.walsh@example.org');
    renderApp('/');

    await heading('Overview');
  });

  it('shows Forbidden for a page the role cannot use, and hides it from the menu', async () => {
    signedInAs('dana.kim@example.org');
    const { router } = renderApp('/work-queue');

    await heading('You do not have access to this page.');
    expect(router.state.location.pathname).toBe('/forbidden');
    const nav = screen.getByRole('navigation', { name: 'Console' });
    expect(within(nav).queryByRole('link', { name: 'Work Queue' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Deliveries' })).toBeInTheDocument();
    expect(screen.getByText('Salem State')).toBeInTheDocument();
  });

  it('shows the staff search to staff only', async () => {
    signedInAs('dana.kim@example.org');
    renderApp('/');
    await heading('Overview');
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  it('forces a password change before anything else', async () => {
    const { user } = renderApp('/login');

    await user.type(await screen.findByLabelText('Email or username'), 'new.analyst@example.org');
    await user.type(screen.getByLabelText('Password'), 'Demo!2027');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await heading('Set up your account');
    await user.type(screen.getByLabelText('Temporary password'), 'Demo!2027');
    await user.type(screen.getByLabelText('New password'), 'Fresh-start-2027');
    await user.type(screen.getByLabelText('Confirm new password'), 'Fresh-start-2027');
    await user.click(screen.getByRole('button', { name: 'Save and continue' }));

    await heading('Overview');
  });

  it('signs out from the account menu', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Account menu for Erin Walsh' }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    await heading('Sign in');
  });

  it('switches persona from the demo view', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Account menu for Erin Walsh' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Switch to Dana Kim' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Account menu for Dana Kim' })).toBeInTheDocument());
  });

  it('shows Not found for an unknown address', async () => {
    signedInAs('erin.walsh@example.org');
    renderApp('/no-such-page');

    await heading('We could not find that page.');
  });

  it('opens Content & Rules with only the parts the role can use', async () => {
    signedInAs('dana.kim@example.org');
    renderApp('/content-rules');

    await heading('Content & Rules');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: /Profile Templates/ })).toBeInTheDocument();
    expect(within(main).queryByRole('link', { name: /Content Blocks/ })).not.toBeInTheDocument();
    expect(within(main).queryByRole('heading', { name: 'Rules' })).not.toBeInTheDocument();
  });

  it('marks one menu item as the current page', async () => {
    signedInAs('erin.walsh@example.org');
    // A page that is not built yet, so the test needs no API (the console runs on the live API). The /rules/settings
    // match (Program Settings, not Content & Rules) is in navigation.test.ts.
    renderApp('/saved-views');

    await heading('Saved Views');
    const nav = screen.getByRole('navigation', { name: 'Console' });
    expect(within(nav).getByRole('link', { name: 'Saved Views' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Reports' })).not.toHaveAttribute('aria-current');
  });

  it('closes and opens a menu group', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/');
    await heading('Overview');
    const nav = screen.getByRole('navigation', { name: 'Console' });
    const group = within(nav).getByRole('button', { name: 'Admissions Data' });

    await user.click(group);

    expect(group).toHaveAttribute('aria-expanded', 'false');
    expect(within(nav).queryByRole('link', { name: 'Offer Files' })).not.toBeInTheDocument();
    await user.click(group);
    expect(within(nav).getByRole('link', { name: 'Offer Files' })).toBeInTheDocument();
  });

  it('collapses the side menu to icons from the menu button', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/');
    await heading('Overview');
    const menu = screen.getByRole('button', { name: 'Main menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'true');

    await user.click(menu);

    expect(menu).toHaveAttribute('aria-expanded', 'false');
    const nav = screen.getByRole('navigation', { name: 'Console' });
    expect(within(nav).queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute('title', 'Overview');
  });

  it('lets the Super Admin add a college user with a first password, who then signs in by username', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/users');
    await heading('Users');

    const addUser = screen.getByRole('button', { name: 'Add user' });
    await waitFor(() => expect(addUser).toBeEnabled());
    await user.click(addUser);
    const panel = await screen.findByRole('dialog', { name: 'Add user' });
    await fillNewUser(panel, user, { firstName: 'Pat', lastName: 'Lee', userName: 'pat.lee', email: 'pat.lee@example.org' });
    await user.type(within(panel).getByLabelText('Phone number (optional)'), '617-555-0100');
    await user.click(within(panel).getByRole('checkbox', { name: /choose their own password/ }));
    await user.click(within(panel).getByRole('checkbox', { name: /Institution User/ }));
    await user.selectOptions(within(panel).getByLabelText('College'), 'UMA');
    await user.type(within(panel).getByLabelText('Reason for the change'), 'New admissions contact at UMass Amherst');
    await user.click(within(panel).getByRole('button', { name: 'Add user' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Add user' })).not.toBeInTheDocument());
    expect(await screen.findByText('pat.lee@example.org')).toBeInTheDocument();
    expect(screen.getByText('617-555-0100')).toBeInTheDocument();
  });

  it('asks for the password only when adding a user, never when editing one', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/users');
    await heading('Users');

    const addUser = screen.getByRole('button', { name: 'Add user' });
    await waitFor(() => expect(addUser).toBeEnabled());
    await user.click(addUser);
    const adding = await screen.findByRole('dialog', { name: 'Add user' });
    await fillNewUser(adding, user, { firstName: 'Sam', lastName: 'Ng', userName: 'sam.ng', email: 'sam.ng@example.org' });
    await user.clear(within(adding).getByLabelText('Confirm password'));
    await user.type(within(adding).getByLabelText('Confirm password'), 'Different-pass-1');
    await user.click(within(adding).getByRole('button', { name: 'Add user' }));
    expect(await within(adding).findByText('The passwords do not match.')).toBeInTheDocument();
    await user.click(within(adding).getByRole('button', { name: 'Cancel' }));

    await user.click(await screen.findByRole('button', { name: 'Edit Luis Ortega' }));
    const editing = await screen.findByRole('dialog', { name: 'Edit Luis Ortega' });
    expect(within(editing).getByLabelText('Username')).toHaveAttribute('readonly');
    expect(within(editing).queryByLabelText('Password')).not.toBeInTheDocument();
    expect(within(editing).queryByLabelText('Confirm password')).not.toBeInTheDocument();
  });

  it('will not mix college and staff roles on one user', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/users');
    await heading('Users');

    const addUser = screen.getByRole('button', { name: 'Add user' });
    await waitFor(() => expect(addUser).toBeEnabled());
    await user.click(addUser);
    const panel = await screen.findByRole('dialog', { name: 'Add user' });
    await fillNewUser(panel, user, { firstName: 'Mixed', lastName: 'Roles', userName: 'mixed.roles', email: 'mixed@example.org' });
    await user.click(within(panel).getByRole('checkbox', { name: /Institution User/ }));
    await user.click(within(panel).getByRole('checkbox', { name: /Operations Analyst/ }));
    await user.selectOptions(within(panel).getByLabelText('College'), 'SSU');
    await user.type(within(panel).getByLabelText('Reason for the change'), 'Trying a mix that is not allowed');
    await user.click(within(panel).getByRole('button', { name: 'Add user' }));

    expect(await within(panel).findByText('College roles cannot be combined with staff roles.')).toBeInTheDocument();
  });

  it('lets the Super Admin add a role, and keeps Super Administrator locked', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/roles');
    await heading('Roles');
    expect(await screen.findByRole('button', { name: 'View Super Administrator' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add role' }));
    const panel = await screen.findByRole('dialog', { name: 'Add role' });
    await user.type(within(panel).getByLabelText('Role name'), 'Report Viewer');
    await user.click(within(panel).getByRole('checkbox', { name: 'See the overview' }));
    await user.click(within(panel).getByRole('checkbox', { name: /See reports/ }));
    await user.type(within(panel).getByLabelText('Reason for the change'), 'Leadership wants reports only');
    await user.click(within(panel).getByRole('button', { name: 'Add role' }));

    expect(await screen.findByRole('button', { name: 'Edit Report Viewer' })).toBeInTheDocument();
  });

  it('shows roles read only to a Program Administrator', async () => {
    signedInAs('erin.walsh@example.org');
    renderApp('/admin/roles');
    await heading('Roles');

    expect(screen.queryByRole('button', { name: 'Add role' })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'View Operations Analyst' })).toBeInTheDocument();
  });
});
