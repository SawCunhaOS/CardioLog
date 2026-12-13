import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useStore } from '@/app/store';
import { TopBar } from '@/app/TopBar';
import { REPORT_ROUTE } from '@/features/exports/lib/share';
import { ProfilesDialog } from '@/features/profiles/ProfilesDialog';
import { RemindersDialog } from '@/features/reminders/RemindersDialog';
import { InstallFooterButton } from '@/features/install/InstallBanner';
import { useReminderNotifications } from '@/features/reminders/useReminderNotifications';
import { WelcomeDialog, markWelcomed, shouldWelcome } from '@/features/welcome/WelcomeDialog';
import { Dialog } from '@/shared/ui/Dialog';
import { useI18n } from '@/shared/i18n';

/** App chrome shared by every route: top bar, tabs, storage alert, footer and dialogs. */
export function Layout() {
  const store = useStore();
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [dialog, setDialog] = useState<'profiles' | 'reminders' | 'welcome' | null>(() => (shouldWelcome(store.readOnly) ? 'welcome' : null));
  useReminderNotifications();
  const close = () => { if (dialog === 'welcome') markWelcomed(); setDialog(null); };

  // a shared link only ever shows its read-only view
  if (store.readOnly && pathname !== REPORT_ROUTE) return <Navigate to={REPORT_ROUTE} replace />;

  return (
    <>
      <TopBar onProfiles={() => setDialog('profiles')} onReminders={() => setDialog('reminders')} />
      <main className="container">
        {!store.storageOk && <p className="notice" role="alert">{t.storageError}</p>}
        {store.storageOk && store.nearFull && <p className="notice" role="status">{t.storageNearFull}</p>}
        <Outlet />
      </main>
      <footer className="site-foot">
        <div className="container site-foot__in">
          <div className="site-foot__about">
            <p className="site-foot__mark"><img src="./icon.svg" alt="" width="32" height="32" /><span>Cuidado Todo Dia<small className="wordmark__slogan">{t.slogan}</small></span></p>
            <p className="site-foot__disclaimer">{t.footer.disclaimer}</p>
          </div>
          <div className="site-foot__side">
            <p className="site-foot__sources">{t.footer.sources}</p>
            {!store.readOnly && <InstallFooterButton />}
          </div>
          <div className="site-foot__meta">
            <span>{t.footer.version(__APP_VERSION__)}</span>
            {!store.readOnly && <span>{t.footer.engine(store.engine)}</span>}
            <span className="site-foot__links">
              <a className="btn btn--text" href="https://github.com/SawCunhaOS/CuidadoTodoDia" target="_blank" rel="noopener noreferrer">{t.footer.code}</a>
              {!store.readOnly && <button className="btn btn--text" type="button" onClick={() => setDialog('welcome')}>{t.welcome.reopen}</button>}
            </span>
          </div>
        </div>
      </footer>
      <Dialog open={dialog === 'profiles'} onClose={close} labelledBy="dlgProfilesTitle">
        <ProfilesDialog profiles={store.state.profiles} onChange={store.patchProfile} onCreate={store.createProfile} onDelete={store.deleteProfile} onClose={close} />
      </Dialog>
      <Dialog open={dialog === 'reminders'} onClose={close} labelledBy="dlgRemTitle">
        <RemindersDialog reminders={store.state.reminders} onChange={store.setReminders} onClose={close} />
      </Dialog>
      <Dialog open={dialog === 'welcome'} onClose={close} labelledBy="dlgWelcomeTitle" dismissible={false}>
        <WelcomeDialog onClose={close} />
      </Dialog>
    </>
  );
}
