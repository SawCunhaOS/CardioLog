import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { StoreProvider } from '@/app/store';
import { I18nProvider } from '@/shared/i18n';
import { router } from '@/app/router';
import '@/shared/styles/index.css';
import '@/features/install/InstallBanner'; // listens for the install offer from the first moment

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <StoreProvider>
        <RouterProvider router={router} />
      </StoreProvider>
    </I18nProvider>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
