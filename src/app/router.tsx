import { Navigate, createHashRouter } from 'react-router';
import { Layout } from '@/app/Layout';
import { REPORT_ROUTE, SHARE_ROUTE } from '@/features/exports/lib/share';
import { TodayPage } from '@/pages/TodayPage';
import { LoadingFallback } from '@/app/LoadingFallback';

// Hash routing: GitHub Pages serves one index.html and has no rewrite for deep links.
// Today is the daily entry point and loads eagerly; analysis pages (charts, exports) load on demand.
export const router = createHashRouter([
  {
    element: <Layout />,
    hydrateFallbackElement: <LoadingFallback />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'historico', lazy: { Component: async () => (await import('@/pages/HistoryPage')).HistoryPage } },
      { path: 'exportar', lazy: { Component: async () => (await import('@/pages/ExportPage')).ExportPage } },
      { path: SHARE_ROUTE.slice(1), lazy: { Component: async () => (await import('@/pages/SharedPage')).SharedPage } },
      { path: REPORT_ROUTE.slice(1), lazy: { Component: async () => (await import('@/pages/SharedPage')).SharedPage } },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
