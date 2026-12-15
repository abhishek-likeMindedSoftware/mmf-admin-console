import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { tokenStore } from '../auth/tokenStore';
import { createApiClient } from './apiClient';

const BASE = 'http://client.test';

describe('createApiClient', () => {
  it('refreshes once for concurrent 401s, then retries each call with the new token', async () => {
    tokenStore.set('old');
    server.use(
      http.get(`${BASE}/thing/:id`, ({ request, params }) =>
        request.headers.get('Authorization') === 'Bearer new'
          ? HttpResponse.json({ data: params.id })
          : new HttpResponse(null, { status: 401 }),
      ),
    );
    const refreshSession = vi.fn(async () => {
      await Promise.resolve();
      tokenStore.set('new');
      return true;
    });
    const onSessionEnded = vi.fn();
    const { http: client } = createApiClient({ baseUrl: BASE, refreshSession, onSessionEnded });

    const results = await Promise.all([client.get('/thing/a'), client.get('/thing/b')]);

    expect(results.map((r) => (r.data as { data: string }).data)).toEqual(['a', 'b']);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('retries with the new token, without refreshing, when the token changed while the call was out', async () => {
    tokenStore.set('old');
    let release: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(`${BASE}/thing`, async ({ request }) => {
        if (request.headers.get('Authorization') === 'Bearer new') return HttpResponse.json({ data: 'ok' });
        await answered;
        return new HttpResponse(null, { status: 401 });
      }),
    );
    const refreshSession = vi.fn(() => Promise.resolve(false));
    const onSessionEnded = vi.fn();
    const { http: client } = createApiClient({ baseUrl: BASE, refreshSession, onSessionEnded });

    const call = client.get('/thing');
    // The user signs in again before the old call's 401 arrives.
    tokenStore.set('new');
    release();

    await expect(call).resolves.toMatchObject({ data: { data: 'ok' } });
    expect(refreshSession).not.toHaveBeenCalled();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('ends the session when the refresh fails', async () => {
    server.use(http.get(`${BASE}/thing`, () => new HttpResponse(null, { status: 401 })));
    const onSessionEnded = vi.fn();
    const { http: client } = createApiClient({
      baseUrl: BASE,
      refreshSession: () => Promise.resolve(false),
      onSessionEnded,
    });

    await expect(client.get('/thing')).rejects.toMatchObject({ response: { status: 401 } });
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('does not refresh for public auth calls', async () => {
    server.use(http.post(`${BASE}/auth/login`, () => new HttpResponse(null, { status: 401 })));
    const refreshSession = vi.fn(() => Promise.resolve(true));
    const { http: client } = createApiClient({ baseUrl: BASE, refreshSession, onSessionEnded: vi.fn() });

    await expect(client.post('/auth/login', {}, { skipAuthRefresh: true })).rejects.toBeDefined();
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
