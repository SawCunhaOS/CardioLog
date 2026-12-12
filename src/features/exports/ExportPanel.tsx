import { useState } from 'react';
import { useStore } from '@/app/store';
import { useI18n } from '@/shared/i18n';
import type { Reading } from '@/shared/lib/readings';
import { Dialog } from '@/shared/ui/Dialog';
import { backupBlob, parseBackup } from './lib/backup';
import { csvBlob } from './lib/csv';
import { backupName, csvName, download, pdfName } from './lib/files';
import { pdfBlob } from './lib/pdf';
import { shareURL } from './lib/share';
import { waURL, whatsText } from './lib/whatsapp';
import { DriveDialog } from './DriveDialog';

/** Every export starts from the same filtered set; the backup is the whole active profile. */
export function ExportPanel({ rows, period }: { rows: Reading[]; period: string }) {
  const { profile, readOnly, restoreProfile } = useStore();
  const i18n = useI18n(), { t } = i18n, E = t.exports;
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [drive, setDrive] = useState(false);
  const guard = () => { if (!rows.length) { setMsg(E.none); return false; } setMsg(''); return true; };

  async function pdf() {
    if (!guard()) return;
    setBusy(true);
    try { download(pdfName(profile), await pdfBlob(profile, rows, period, i18n)); }
    catch { setMsg(E.pdfError); }
    finally { setBusy(false); }
  }
  async function link() {
    if (!guard()) return;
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
          <div className="row">
            <button className="btn" type="button" onClick={() => void pdf()} disabled={busy} aria-busy={busy}>{busy ? E.pdfBusy : E.pdf}</button>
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
