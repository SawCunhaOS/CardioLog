import type { Messages } from '@/shared/i18n/messages/pt-BR';

/*
 * Google Drive: OAuth 2.0 with the SITE's Client ID, injected at build time from the deploy
 * (VITE_GOOGLE_CLIENT_ID), never written in the source. Scope drive.file: the app only sees
 * the files it creates in the user's Drive.
 */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
/** The slice of Google Identity Services used here (https://developers.google.com/identity/oauth2/web). */
interface TokenResponse { access_token: string; expires_in?: number; error?: string }
interface TokenClient { requestAccessToken: () => void }
interface GoogleIdentity {
  accounts: { oauth2: { initTokenClient: (cfg: { client_id: string; scope: string; callback: (t: TokenResponse) => void; error_callback?: () => void }) => TokenClient } };
}
declare global { interface Window { google?: GoogleIdentity } }
function loadGIS(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.onload = () => ok(); s.onerror = fail;
    document.head.append(s);
  });
}
/** Access token kept in memory only, so a second upload in the same visit needs no new sign-in. */
let session: { token: string; until: number } | null = null;

function signIn(m: Messages['drive']): Promise<string> {
  if (session && Date.now() < session.until) return Promise.resolve(session.token);
  return new Promise((resolve, reject) => {
    window.google!.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: 'https://www.googleapis.com/auth/drive.file',
      error_callback: () => reject(new Error(m.cancelled)),
      callback: (tok) => {
        if (tok.error) return reject(new Error(m.denied(tok.error)));
        session = { token: tok.access_token, until: Date.now() + ((tok.expires_in ?? 3600) - 60) * 1000 };
        resolve(tok.access_token);
      },
    }).requestAccessToken();
  });
}

/** Signs in with Google (once per visit) and uploads; resolves and rejects with messages in the active language. */
export async function uploadToDrive(name: string, blob: Blob, m: Messages['drive']): Promise<string> {
  if (!GOOGLE_CLIENT_ID) throw new Error(m.notConfigured);
  await loadGIS().catch(() => { throw new Error(m.gisFailed); });
  const token = await signIn(m);
  const body = new FormData();
  body.append('metadata', new Blob([JSON.stringify({ name, mimeType: blob.type })], { type: 'application/json' }));
  body.append('file', blob);
  let r: Response;
  try {
    r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body });
  } catch { throw new Error(m.offline); }
  if (r.status === 401) session = null; // expired or revoked: the next try signs in again
  if (!r.ok) throw new Error(m.rejected(r.status));
  return m.done(name);
}
