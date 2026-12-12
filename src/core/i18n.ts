import { ne } from './strings.ne';
import { en } from './strings.en';
import type { Lang } from './format';

export type Key = keyof typeof ne;
type Dict = Record<Key, string>;

const dicts: Record<Lang, Dict> = { ne, en };

export function dict(lang: Lang): Dict {
  return dicts[lang] ?? ne;
}

/** Looks up a key and fills {name} slots. */
export function tr(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = dict(lang)[key] ?? ne[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}

export const LANG_KEY = 'gaaro.lang';

/** Language is also kept in localStorage so the very first paint is in the right language. */
export function rememberLang(lang: Lang) {
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* blocked storage */ }
}

export function initialLang(): Lang {
  try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ne'; } catch { return 'ne'; }
}
