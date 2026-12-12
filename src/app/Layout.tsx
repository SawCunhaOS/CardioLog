import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useStore } from '@/app/store';
import { TopBar } from '@/app/TopBar';
import { SHARE_ROUTE } from '@/features/exports/lib/share';
import { ProfilesDialog } from '@/features/profiles/ProfilesDialog';
import { RemindersDialog } from '@/features/reminders/RemindersDialog';
import { MedsPanel } from '@/features/meds/MedsPanel';
import { CalendarExport } from '@/features/reminders/CalendarExport';
import { useReminderNotifications } from '@/features/reminders/useReminderNotifications';
import { WelcomeDialog, markWelcomed, shouldWelcome } from '@/features/welcome/WelcomeDialog';
import { Dialog } from '@/shared/ui/Dialog';
import { Toast } from '@/shared/ui/Toast';
import { useI18n } from '@/shared/i18n';

/** App chrome shared by every route: top bar, tabs, storage alert, footer, dialogs and toast. */
export function Layout() {
  const store = useStore();
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [dialog, setDialog] = useState<'profiles' | 'reminders' | 'welcome' | null>(() => (shouldWelcome(store.readOnly, store.profile.records.length) ? 'welcome' : null));
  useReminderNotifications();
  const close = () => { if (dialog === 'welcome') markWelcomed(); setDialog(null); };

  // a shared link only ever shows its read-only view
  if (store.readOnly && pathname !== SHARE_ROUTE) return <Navigate to={SHARE_ROUTE} replace />;

  return (
    <>
      <TopBar onProfiles={() => setDialog('profiles')} onReminders={() => setDialog('reminders')} />
      <main className="container">
        {!store.storageOk && <p className="notice" role="alert">{t.storageError}</p>}
        {store.storageOk && store.nearFull && <p className="notice" role="status">{t.storageNearFull}</p>}
        <Outlet />
      </main>
      <footer>
        <div className="container">
          <p>{t.footer.disclaimer}</p>
          <p>{t.footer.sources}</p>
          {!store.readOnly && <p className="small">{t.footer.engine(store.engine)}</p>}
          {!store.readOnly && <p><button className="btn btn--text" type="button" onClick={() => setDialog('welcome')}>{t.welcome.reopen}</button></p>}
        </div>
      </footer>
      <Dialog open={dialog === 'profiles'} onClose={close} labelledBy="dlgProfilesTitle">
        <ProfilesDialog profiles={store.state.profiles} onChange={store.patchProfile} onCreate={store.createProfile} onDelete={store.deleteProfile} onClose={close} />
      </Dialog>
      <Dialog open={dialog === 'reminders'} onClose={close} labelledBy="dlgRemTitle">
        <RemindersDialog reminders={store.state.reminders} onSave={(r) => { store.setReminders(r); close(); }} onClose={close} />
        <MedsPanel />
        <CalendarExport />
      </Dialog>
      <Dialog open={dialog === 'welcome'} onClose={close} labelledBy="dlgWelcomeTitle">
        <WelcomeDialog onClose={close} />
      </Dialog>
      <Toast toast={store.toast} onDone={store.clearToast} undoLabel={t.records.undo} />
    </>
  );
}
