import { useRef, useState } from 'react';
import { useStore } from '@/app/store';
import { useI18n } from '@/shared/i18n';
import type { Reading } from '@/shared/lib/readings';
import { Dialog } from '@/shared/ui/Dialog';
import { backupBlob, parseBackup } from './lib/backup';
import { csvBlob } from './lib/csv';
import { backupName, csvName, download, pdfName } from './lib/files';
import { PDF_FULL_LIMIT, pdfBlob } from './lib/pdf';
import { shareURL } from './lib/share';
import { waURL, whatsText } from './lib/whatsapp';
import { DriveDialog } from './DriveDialog';

/** A URL carries the readings compressed; past this it gets too long for browsers and messengers. */
const LINK_LIMIT = 1500;

/** Every export starts from the same filtered set; the backup is the whole active profile. */
export function ExportPanel({ rows, period }: { rows: Reading[]; period: string }) {
  const { profile, readOnly, restoreProfile } = useStore();
  const i18n = useI18n(), { t } = i18n, E = t.exports;
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const busy = progress !== null;
  const long = rows.length > PDF_FULL_LIMIT;
  const [drive, setDrive] = useState(false);
  const guard = () => { if (!rows.length) { setMsg(E.none); return false; } setMsg(''); return true; };

  async function pdf() {
    if (!guard()) return;
    abort.current = new AbortController();
    setProgress(0);
    try { download(pdfName(profile), await pdfBlob(profile, rows, period, i18n, { full: !long || full, onProgress: setProgress, signal: abort.current.signal })); }
    catch (e) { setMsg(e instanceof DOMException && e.name === 'AbortError' ? E.pdfCancelled : E.pdfError); }
    finally { setProgress(null); abort.current = null; }
  }
  async function link() {
    if (!guard()) return;
    if (rows.length > LINK_LIMIT) { setMsg(E.linkTooBig(LINK_LIMIT)); return; }
    const url = shareURL(profile, rows);
    try { await navigator.clipboard.writeText(url); setMsg(E.linkCopied(rows.length)); }
    catch { window.prompt(E.linkPrompt, url); }
  }
  async function restore(file: File | undefined) {
    if (!file) return;
    try { setMsg(restoreProfile(parseBackup(await file.text(), E.restoredName))); }
    catch { setMsg(E.invalidBackup); }
  }

  return (
    <div>
      <div className="exports">
        <div>
          <h2>{E.doctor}</h2>
          <p className="small muted">{E.doctorBody}</p>
          {long && (
            <label className="check small">
              <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} disabled={busy} />
              {E.includeAll(rows.length)}
            </label>
          )}
          {busy && <progress className="progress" max={100} value={progress} aria-label={E.pdfProgress(progress)} />}
          <div className="row">
            <button className="btn" type="button" onClick={() => void pdf()} disabled={busy} aria-busy={busy}>{busy ? E.pdfProgress(progress) : E.pdf}</button>
            {busy && <button className="btn btn--text" type="button" onClick={() => abort.current?.abort()}>{E.cancel}</button>}
            <button className="btn" type="button" onClick={() => guard() && download(csvName(profile), csvBlob(profile, rows, i18n))}>{E.csv}</button>
          </div>
        </div>
        <div>
          <h2>{E.share}</h2>
          <p className="small muted">{E.shareBody}</p>
          <div className="row">
            {/* a real link, not window.open: mobile browsers and installed apps may block a scripted popup */}
            {rows.length ? (
              <a className="btn" href={waURL(whatsText(profile, rows, period, i18n))} target="_blank" rel="noopener noreferrer">{E.whatsapp}</a>
            ) : (
              <button className="btn" type="button" onClick={guard}>{E.whatsapp}</button>
            )}
            <button className="btn" type="button" onClick={() => void link()}>{E.link}</button>
          </div>
        </div>
        {!readOnly && (
          <div>
            <h2>{E.backup}</h2>
            <p className="small muted">{E.backupBody}</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => download(backupName(profile), backupBlob(profile))}>{E.json}</button>
              <label className="btn" htmlFor="restoreFile">{E.restore}</label>
              <input className="visually-hidden" type="file" id="restoreFile" accept="application/json,.json" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ''; }} />
              <button className="btn" type="button" onClick={() => setDrive(true)}>{E.drive}</button>
            </div>
          </div>
        )}
      </div>
      <p className="help" aria-live="polite">{msg}</p>
      <Dialog open={drive} onClose={() => setDrive(false)} labelledBy="dlgDriveTitle">
        <DriveDialog rows={rows} period={period} onClose={() => setDrive(false)} />
      </Dialog>
    </div>
  );
}
