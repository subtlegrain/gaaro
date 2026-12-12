import { ne } from './strings.ne';
import type { Lang } from './format';

export type Key = keyof typeof ne;
type Dict = Record<Key, string>;

const dicts: Partial<Record<Lang, Dict>> = { ne };

export function registerLang(lang: Lang, d: Dict) {
  dicts[lang] = d;
}

export function dict(lang: Lang): Dict {
  return dicts[lang] ?? ne;
}

/** Looks up a key and fills {name} slots. */
export function tr(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = dict(lang)[key] ?? ne[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
