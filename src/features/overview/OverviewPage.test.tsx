import type { OverviewDto } from '@mmf/shared';
import { screen, within } from '@testing-library/react';
import { http } from 'msw';
import { OverviewRoutes } from '@/api/routes';
import { api, ok } from '@/mocks/http';
import { renderApp, signedInAs } from '@/test/renderApp';
import { server } from '@/test/server';

// The API's answer shapes (DHE_CONSOLE_PLAN.md section 8.2 OverviewDto), stubbed per test: the page reads the live API.
const days = (counts: Record<string, number>) =>
  Array.from({ length: 30 }, (_, index) => {
    const date = new Date(Date.UTC(2027, 1, 13 + index)).toISOString().slice(0, 10);
    return { date, count: counts[date] ?? 0 };
  });

const staffOverview: OverviewDto = {
  term: { code: 'FA2027', name: 'Fall 2027' },
  institution: null,
  tiles: { studentsWithOffers: 400, linked: 310, linkedPercent: 78, claimsSubmitted: 165, delivered: 145, acknowledged: 25, openWorkItems: 24 },
  claimsPerDay: days({ '2027-03-14': 4, '2027-03-13': 2 }),
  claimsBySegment: [
    { segment: 'CommunityCollege', count: 60 },
    { segment: 'StateUniversity', count: 70 },
    { segment: 'UMass', count: 35 },
  ],
  funnel: [
    { stage: 'Offers', count: 400 },
    { stage: 'Linked', count: 310 },
    { stage: 'ClaimStarted', count: 180 },
    { stage: 'Submitted', count: 165 },
  ],
  actionsWaiting: [
    { key: 'LockedAccount', label: 'Locked accounts', count: 6, overdue: 2, route: '/work-queue?filter=type%3Ain%3ALockedAccount' },
    { key: 'StudentQuestion', label: 'Student questions', count: 3, overdue: 0, route: '/work-queue?filter=type%3Ain%3AStudentQuestion' },
  ],
};

const danaOverview: OverviewDto = {
  ...staffOverview,
  institution: { code: 'SSU', shortName: 'Salem State', slug: 'salem-state', segment: 'StateUniversity' },
  tiles: { ...staffOverview.tiles, openWorkItems: null },
  claimsBySegment: [{ segment: 'StateUniversity', count: 38 }],
  actionsWaiting: [
    { key: 'DeliveredNotAcknowledged', label: 'Delivered, not yet acknowledged', count: 30, overdue: 0, route: '/deliveries' },
    { key: 'DocumentsToReview', label: 'Documents to review', count: 1, overdue: 0, route: '/document-requests' },
  ],
};

const answer = (overview: OverviewDto) => server.use(http.get(api(OverviewRoutes.overview), () => ok(overview)));

describe('Overview', () => {
  it('shows staff the program figures, the actions waiting and text for every chart', async () => {
    answer(staffOverview);
    signedInAs('erin.walsh@example.org');
    renderApp('/');

    expect(await screen.findByText('78% of students with offers')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open work items/ })).toHaveAttribute('href', expect.stringContaining('/work-queue?'));
    expect(screen.getByRole('link', { name: /Students with offers/ })).toHaveAttribute('href', expect.stringContaining('/students?'));

    const actions = screen.getByRole('region', { name: 'Actions waiting on you' });
    expect(within(actions).getByRole('link', { name: 'Locked accounts' })).toHaveAttribute('href', staffOverview.actionsWaiting?.[0]?.route);
    expect(within(actions).getByText('2 overdue')).toBeInTheDocument();

    const funnel = screen.getByRole('list', { name: 'Linking funnel' });
    expect(within(funnel).getByText('Started a claim')).toBeInTheDocument();
    expect(within(funnel).getByText('(45%)')).toBeInTheDocument();
    expect(screen.getByText(/6 claims submitted in the last 30 days/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Claims submitted per day, last 30 days' })).toBeInTheDocument();
  });

  it('shows an institution user their college only, without the work queue', async () => {
    answer(danaOverview);
    signedInAs('dana.kim@example.org');
    renderApp('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Salem State Overview' })).toBeInTheDocument();
    expect(screen.queryByText('Open work items')).not.toBeInTheDocument();
    // Dana cannot open Students & Profiles, so its figures are not links.
    expect(screen.queryByRole('link', { name: /Students with offers/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Delivered, not yet acknowledged' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Claims by segment' })).toHaveTextContent('State universities');
  });
});
