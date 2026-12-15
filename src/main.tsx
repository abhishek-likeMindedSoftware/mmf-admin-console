import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/index.scss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppProviders } from '@/app/AppProviders';
import { appRoutes } from '@/app/routes';
import { createAppStore } from '@/app/store';

async function start() {
  // Mock mode starts the mock API before the first request (DHE_CONSOLE_PLAN.md section 9.1). The condition is static,
  // so a live build contains no mock code.
  if (import.meta.env.VITE_API_MODE === 'mock') {
    const { startMockApi } = await import('@/mocks/browser');
    await startMockApi();
  }

  const container = document.getElementById('root');
  if (!container) throw new Error('The page has no #root element.');

  const store = createAppStore();
  const router = createBrowserRouter(appRoutes);

  createRoot(container).render(
    <StrictMode>
      <AppProviders store={store}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

void start();
