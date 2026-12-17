import type { AttentionDto } from '@mmf/shared';
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { AttentionRoutes } from '@/api/routes';
import { api, ok } from '@/mocks/http';
import { renderApp, signedInAs } from '@/test/renderApp';
import { server } from '@/test/server';

// The API's answer (AttentionDto), stubbed per test: the shell reads the live API.
const waiting: AttentionDto = {
  items: [
    { key: 'workQueue', count: 6, message: '6 open work items in the Work Queue', route: '/work-queue?filter=status%3Ain%3ANew' },
    { key: 'messages', count: 3, message: '3 students sent messages you have not read', route: '/messages' },
    { key: 'deliveries', count: 1, message: '1 student with a failed delivery', route: '/deliveries?filter=status%3Aeq%3AFailed' },
  ],
};

const answer = (attention: AttentionDto) => server.use(http.get(api(AttentionRoutes.attention), () => ok(attention)));

describe('menu badges and the notification bell', () => {
  it('puts the count of what waits on the menu items that handle it, and none on the others', async () => {
    answer(waiting);
    signedInAs('erin.walsh@example.org');
    renderApp('/');

    expect(await screen.findByRole('link', { name: /Messages, 3 waiting/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Work Queue, 6 waiting/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Deliveries, 1 waiting/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Offers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile Corrections' })).toBeInTheDocument();
  });

  it('shows the total on the bell and lists each thing in its menu, linking to where it is handled', async () => {
    answer(waiting);
    signedInAs('erin.walsh@example.org');
    const { user, router } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Notifications, 10 waiting' }));
    const menu = screen.getByRole('menu', { name: 'Notifications, 10 waiting' });
    expect(within(menu).getByRole('menuitem', { name: '6 open work items in the Work Queue' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: '1 student with a failed delivery' })).toBeInTheDocument();

    await user.click(within(menu).getByRole('menuitem', { name: '3 students sent messages you have not read' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/messages'));
  });

  it('says so when nothing waits, and shows no badges', async () => {
    signedInAs('erin.walsh@example.org');
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Notifications, none waiting' }));

    expect(screen.getByText('Nothing needs your attention')).toBeInTheDocument();
    expect(screen.queryByText(/waiting$/)).not.toBeInTheDocument();
  });
});
