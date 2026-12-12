// Backup: a JSON file, or the same JSON squeezed into a text code with lz-string.
import LZString from 'lz-string';
import { hydrate, type AppState } from './state';

export const BACKUP_KIND = 'gaaro-backup';
export const QR_MAX = 2048; // characters; beyond this a phone camera struggles

export function toBackupJson(s: AppState, now = new Date()): string {
  const { jobs, prices, assumptions, settings, currentJobId } = s;
  return JSON.stringify({ kind: BACKUP_KIND, v: 1, savedAt: now.toISOString(), data: { jobs, prices, assumptions, settings, currentJobId } });
}

export function fromBackupJson(text: string, base: AppState): AppState | null {
  try {
    const o = JSON.parse(text);
    if (!o || o.kind !== BACKUP_KIND || !o.data) return null;
    const st = hydrate({ ...base, ...o.data });
    return { ...st, drafts: base.drafts, kind: base.kind };
  } catch {
    return null;
  }
}

export function toCode(s: AppState): string {
  return LZString.compressToEncodedURIComponent(toBackupJson(s));
}

export function fromCode(code: string, base: AppState): AppState | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(code.trim());
    return json ? fromBackupJson(json, base) : null;
  } catch {
    return null;
  }
}

export function qrFits(code: string): boolean {
  return code.length <= QR_MAX;
}
