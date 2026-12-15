import { screen, waitFor, within } from '@testing-library/react';
import { renderApp, signedInAs } from '@/test/renderApp';

const grid = () => screen.findByRole('table', { name: 'Students' });

describe('Students grid (shared DataGrid)', () => {
  it('pages, searches and sorts on the server', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/students');
    await screen.findByRole('heading', { level: 1, name: 'Students & Profiles' });
    expect(await screen.findByText('1 to 50 of 400')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(await screen.findByText('51 to 100 of 400')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search students'), 'Pierre');
    expect(await screen.findByText('1 to 1 of 1')).toBeInTheDocument();
    expect(within(await grid()).getByRole('link', { name: /Pierre, Jordan/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Student' }));
    await waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Student/ })).toHaveAttribute('aria-sort', 'ascending'),
    );
  });

  it('filters by column values, shows the filter summary and clears it', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/students');
    await screen.findByText('1 to 50 of 400');

    await user.click(screen.getByRole('button', { name: 'Filter and sort Link status' }));
    const menu = await screen.findByRole('dialog', { name: 'Filter and sort Link status' });
    await user.click(await within(menu).findByLabelText('Locked'));
    await user.click(within(menu).getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('Link status is any of Locked')).toBeInTheDocument();
    const table = await grid();
    await waitFor(() => expect(within(table).queryByText('Linked by verification')).not.toBeInTheDocument());
    expect(within(table).getAllByText('Locked').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(await screen.findByText('1 to 50 of 400')).toBeInTheDocument();
  });

  it('applies a system view and groups by a column', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/students');
    await screen.findByText('1 to 50 of 400');

    await user.click(screen.getByRole('button', { name: 'Views' }));
    await user.click(screen.getByRole('menuitem', { name: 'Claimed' }));
    expect(await screen.findByText('Claim is not blank')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filter and sort School' }));
    const menu = await screen.findByRole('dialog', { name: 'Filter and sort School' });
    await user.click(within(menu).getByRole('button', { name: 'Group by this column' }));
    expect(await screen.findByText('Grouped by School')).toBeInTheDocument();
    expect((await screen.findAllByRole('button', { name: /^School: / })).length).toBeGreaterThan(0);
  });

  it('opens for the Operations Analyst and is not in the Institution User role', async () => {
    signedInAs('luis.ortega@example.org');
    const first = renderApp('/students');
    expect(await screen.findByText('1 to 50 of 400')).toBeInTheDocument();
    first.unmount();

    signedInAs('dana.kim@example.org');
    renderApp('/students');
    expect(await screen.findByText(/Your role does not include this page/)).toBeInTheDocument();
  });
});
