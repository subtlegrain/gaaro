import { useEffect, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Icon } from './icons';
import { fromBackupJson, fromCode, qrFits, toBackupJson, toCode } from '../core/backup';
import type { AppState } from '../core/state';
import { copyText } from './share';

export function BackupCard() {
  const { s, set, t, toast } = useApp();
  const [code, setCode] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const [pending, setPending] = useState<AppState | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    setQr(null);
    if (!code || !qrFits(code)) return;
    let alive = true;
    import('qrcode')
      .then((m) => m.toDataURL(code, { errorCorrectionLevel: 'L', margin: 2, width: 320 }))
      .then((u) => alive && setQr(u))
      .catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [code]);

  const ask = (st: AppState | null) => {
    if (!st) { setErr(t('badBackup')); return; }
    setErr('');
    setPending(st);
  };

  const saveFile = () => {
    try {
      const blob = new Blob([toBackupJson(s)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gaaro-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setCode(toCode(s));
    }
  };

  return (
    <section class="card backup" data-testid="backup">
      <h2><Icon n="download" /> {t('backupTitle')}</h2>
      <p class="muted">{t('backupHint')}</p>
      <div class="row">
        <button class="btn" data-testid="backup-file" onClick={saveFile}><Icon n="download" /> {t('exportFile')}</button>
        <label class="btn">
          <Icon n="upload" /> {t('importFile')}
          <input type="file" accept="application/json,.json" class="sr" data-testid="backup-import"
            onChange={async (e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) ask(fromBackupJson(await f.text(), s));
              (e.target as HTMLInputElement).value = '';
            }} />
        </label>
      </div>
      <button class="btn ghost wide" data-testid="show-code" onClick={() => setCode(code ? null : toCode(s))}><Icon n="text" /> {t('showCode')}</button>
      {code && (
        <div class="code-box">
          <textarea readOnly rows={4} value={code} aria-label={t('backupCode')} data-testid="code" />
          <button class="btn sm" onClick={async () => toast((await copyText(code)) ? t('copied') : t('shareFallback'))}><Icon n="copy" size={18} /> {t('copy')}</button>
          {qrFits(code) ? (qr && <img class="qr" src={qr} alt={t('backupCode')} data-testid="qr" />) : <p class="muted" data-testid="qr-too-big">{t('qrTooBig')}</p>}
        </div>
      )}
      <label class="field">
        <span>{t('pasteCode')}</span>
        <textarea rows={3} value={paste} onInput={(e) => setPaste((e.target as HTMLTextAreaElement).value)} data-testid="paste-code" />
      </label>
      <button class="btn wide" disabled={!paste.trim()} onClick={() => ask(fromCode(paste, s))}><Icon n="upload" /> {t('restore')}</button>
      {err && <p class="warn">{err}</p>}
      {pending && (
        <div class="confirm">
          <p>{t('confirmRestore')}</p>
          <div class="row">
            <button class="btn danger" data-testid="confirm-restore" onClick={() => { set(() => pending); setPending(null); setPaste(''); toast(t('restored')); }}>
              <Icon n="check" /> {t('restore')}
            </button>
            <button class="btn ghost" onClick={() => setPending(null)}><Icon n="close" /> {t('cancelEdit')}</button>
          </div>
        </div>
      )}
    </section>
  );
}
