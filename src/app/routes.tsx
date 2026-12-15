import type { RouteObject } from 'react-router';
import { PublicOnly, RequireAuth, RequirePermission } from '@/auth/guards';
import { ForbiddenPage } from '@/features/errors/ForbiddenPage';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { RouteErrorPage } from '@/features/errors/RouteErrorPage';
import { PendingFeaturePage } from '@/features/pending/PendingFeaturePage';
import { AuthLayout } from '@/layout/AuthLayout';
import { ConsoleLayout } from '@/layout/ConsoleLayout';
import { type FeatureRoute, featureRoutes } from './featureRoutes';
import { lazyPage } from './lazyPage';
import { paths } from './paths';

function featureRoute(feature: FeatureRoute): RouteObject {
  const pageRoutes: RouteObject[] = feature.paths.map((path) =>
    feature.lazy
      ? { path, lazy: feature.lazy }
      : { path, element: <PendingFeaturePage title={feature.title} milestone={feature.milestone} /> },
  );
  return {
    element: <RequirePermission permission={feature.permission} demoOnly={feature.demoOnly} />,
    children: pageRoutes,
  };
}

/** Every console route (DHE_CONSOLE_PLAN.md section 7.5). Shared by the browser router and the tests. */
export const appRoutes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: paths.login,
                lazy: lazyPage(
                  () => import('@/features/auth/LoginPage'),
                  (m) => m.LoginPage,
                ),
              },
              {
                path: paths.forgotPassword,
                lazy: lazyPage(
                  () => import('@/features/auth/ForgotPasswordPage'),
                  (m) => m.ForgotPasswordPage,
                ),
              },
              {
                path: paths.resetPassword,
                lazy: lazyPage(
                  () => import('@/features/auth/ResetPasswordPage'),
                  (m) => m.ResetPasswordPage,
                ),
              },
            ],
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: paths.changePassword,
                lazy: lazyPage(
                  () => import('@/features/auth/ChangePasswordPage'),
                  (m) => m.ChangePasswordPage,
                ),
              },
            ],
          },
          {
            element: <ConsoleLayout />,
            children: [
              ...featureRoutes.map(featureRoute),
              { path: paths.forbidden, element: <ForbiddenPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
