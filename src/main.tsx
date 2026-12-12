import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { StoreProvider } from '@/app/store';
import { boot } from '@/shared/lib/storage';
import { I18nProvider } from '@/shared/i18n';
import { router } from '@/app/router';
import '@/shared/styles/index.css';
import '@/features/install/InstallBanner'; // listens for the install offer from the first moment

// the saved data is read before the first render, so no screen ever shows an empty profile by mistake
void boot().then((b) => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <StoreProvider boot={b}>
        <RouterProvider router={router} />
      </StoreProvider>
    </I18nProvider>
  </StrictMode>,
));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
