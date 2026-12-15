import { setupServer } from 'msw/node';
import { handlers } from '@/mocks/handlers';

/** The same mock API the browser uses, for tests in Node. */
export const server = setupServer(...handlers);
