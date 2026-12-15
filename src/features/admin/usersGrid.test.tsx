import { screen, within } from '@testing-library/react';
import { renderApp, signedInAs } from '@/test/renderApp';

const table = () => screen.findByRole('table', { name: 'Console users' });

describe('Users grid (shared DataGrid)', () => {
  it('filters by role and college, and searches on the server', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/users');
    expect(await within(await table()).findByText('Erin Walsh')).toBeInTheDocument();
    expect(screen.getByText('1 to 6 of 6')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filter and sort Roles' }));
    const menu = await screen.findByRole('dialog', { name: 'Filter and sort Roles' });
    await user.click(await within(menu).findByLabelText('Operations Analyst'));
    await user.click(within(menu).getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('Roles is any of Operations Analyst')).toBeInTheDocument();
    expect(await screen.findByText('1 to 2 of 2')).toBeInTheDocument();
    const grid = await table();
    expect(within(grid).getByText('Luis Ortega')).toBeInTheDocument();
    expect(within(grid).getByText('New Analyst')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filter' }));
    await user.type(screen.getByLabelText('Search console users'), 'salem');
    expect(await screen.findByText('No users match')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Search console users'));
    await user.type(screen.getByLabelText('Search console users'), 'dana');
    expect(await within(await table()).findByText('Dana Kim')).toBeInTheDocument();
    expect(screen.getByText('1 to 1 of 1')).toBeInTheDocument();
  });

  it('applies the College users view and opens Edit from a row', async () => {
    signedInAs('superadmin@example.org');
    const { user } = renderApp('/admin/users');
    await within(await table()).findByText('Erin Walsh');

    await user.click(screen.getByRole('button', { name: 'Views' }));
    await user.click(screen.getByRole('menuitem', { name: 'College users' }));
    expect(await screen.findByText('College is not blank')).toBeInTheDocument();
    expect(await screen.findByText('1 to 1 of 1')).toBeInTheDocument();

    const edit = await screen.findByRole('button', { name: 'Edit Dana Kim' });
    await user.click(edit);
    expect(await screen.findByRole('dialog', { name: /Dana Kim/ })).toBeInTheDocument();
  });
});
