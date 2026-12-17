import type { AttentionDto } from '@mmf/shared';
import { http } from 'msw';
import { setupServer } from 'msw/node';
import { AttentionRoutes } from '@/api/routes';
import { handlers } from '@/mocks/handlers';
import { api, ok } from '@/mocks/http';

const nothingWaiting: AttentionDto = { items: [] };

/**
 * The same mock API the browser uses, for tests in Node. Every page sits in the console shell, which asks what waits on
 * the user (menu badges and the bell); unless a test says otherwise, nothing does.
 */
export const server = setupServer(http.get(api(AttentionRoutes.attention), () => ok(nothingWaiting)), ...handlers);
