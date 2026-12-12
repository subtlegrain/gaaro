import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppState } from '../core/state';
import { tr, type Key } from '../core/i18n';
import { sanitizeAssumptions } from '../core/assumptions';

export interface Ctx {
  s: AppState;
  set: (fn: (s: AppState) => AppState) => void;
  toast: (msg: string) => void;
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx);

export function useApp() {
  const c = useContext(AppCtx);
  const lang = c.s.settings.lang;
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  return { ...c, lang, t, unit: c.s.settings.unit, a: sanitizeAssumptions(c.s.assumptions) };
}
