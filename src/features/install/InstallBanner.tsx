import { useState, useSyncExternalStore } from 'react';
import { useI18n } from '@/shared/i18n';
import { Icon } from '@/shared/ui/Icon';

/** Chrome/Edge/Samsung on Android (and desktop Chromium) offer installation through this event. */
interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/* Captured at import time (main.tsx imports this module), because the event can fire before the page renders. */
let offer: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as BeforeInstallPromptEvent; notify(); });
window.addEventListener('appinstalled', () => { offer = null; notify(); });
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

const KEY = 'cuidado:install-dismissed';
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
/** iPhone and iPad (iPadOS reports itself as a Mac with touch): no install event, only "Add to Home Screen". */
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Opens the browser's install prompt; true if the person accepted. */
async function runOffer(prompt: BeforeInstallPromptEvent) {
  await prompt.prompt();
  const ok = (await prompt.userChoice).outcome === 'accepted';
  offer = null; notify();
  return ok;
}

export function InstallBanner() {
  const { t } = useI18n(), I = t.install;
  const prompt = useSyncExternalStore(subscribe, () => offer);
  const [hidden, setHidden] = useState(() => installed() || localStorage.getItem(KEY) === '1');
  const ios = isIOS();
  if (hidden || (!prompt && !ios)) return null;

  const dismiss = () => { localStorage.setItem(KEY, '1'); setHidden(true); };
  async function install() { if (prompt && await runOffer(prompt)) setHidden(true); }
  return (
    <section className="notice notice--ro" aria-label={I.title}>
      <p>{ios ? I.ios : I.body}</p>
      {!ios && <button className="btn btn--primary" type="button" onClick={() => void install()}>{I.button}</button>}
      <button className="btn btn--quiet" type="button" onClick={dismiss}>{I.dismiss}</button>
    </section>
  );
}

/** Footer way back to installing after "Not now": the browser prompt, or the iPhone steps. Hidden once installed. */
export function InstallFooterButton() {
  const { t } = useI18n(), I = t.install;
  const prompt = useSyncExternalStore(subscribe, () => offer);
  const [steps, setSteps] = useState(false);
  const ios = isIOS();
  if (installed() || (!prompt && !ios)) return null;
  return (
    <div className="site-foot__install">
      <button className="btn" type="button" aria-expanded={ios ? steps : undefined}
        onClick={() => (prompt ? void runOffer(prompt) : setSteps(!steps))}><Icon name="download" />{I.button}</button>
      {steps && <p>{I.ios}</p>}
    </div>
  );
}
