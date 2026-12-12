// Human labels for lengths and items, in the user's units and digits.
import { fmtNum, type Lang } from './format';
import { tr } from './i18n';
import type { Item, Opening } from './types';
import { mmToFtIn } from './units';
import type { UnitMode } from './state';
import { THICK_INCH } from './estimate';

export function fmtLen(mm: number, lang: Lang, unit: UnitMode): string {
  if (unit === 'm') return fmtNum(mm / 1000, lang, 2) + ' ' + tr(lang, 'u_mShort');
  const { ft, inch } = mmToFtIn(mm);
  return fmtNum(ft, lang) + "'-" + fmtNum(inch, lang, 1) + '"';
}

export function fmtInch(n: number, lang: Lang): string {
  return fmtNum(n, lang, 1) + '"';
}

export function fmtRatio(parts: number[], lang: Lang): string {
  return parts.map((p) => fmtNum(p, lang, 2)).join(':');
}

export function openingsSummary(ops: Opening[], lang: Lang): string {
  const counts = new Map<string, number>();
  for (const o of ops) counts.set(o.preset, (counts.get(o.preset) ?? 0) + o.count);
  return [...counts.entries()]
    .filter(([, n]) => n > 0)
    .map(([k, n]) => tr(lang, ('op_' + k) as never) + ' ' + fmtNum(n, lang))
    .join(', ');
}

/** e.g. "गारो ९"  ·  १०'-०" × ९'-०"  ·  ढोका १ घटाएर" */
export function describeItem(it: Item, lang: Lang, unit: UnitMode): { title: string; dims: string } {
  if (it.kind === 'wall') {
    const ops = openingsSummary(it.openings, lang);
    return {
      title: tr(lang, 'wallLabel', { t: fmtInch(THICK_INCH[it.thick], lang) }),
      dims: fmtLen(it.L, lang, unit) + ' × ' + fmtLen(it.H, lang, unit) + (ops ? ' · ' + tr(lang, 'openingsCount', { list: ops }) : '')
    };
  }
  if (it.kind === 'plaster') {
    const ops = openingsSummary(it.openings, lang);
    return {
      title: tr(lang, 'plasterLabel', { s: tr(lang, it.sides === 2 ? 'side2' : 'side1'), t: fmtNum(it.t, lang) + ' ' + tr(lang, 'u_mmShort') }),
      dims: fmtLen(it.L, lang, unit) + ' × ' + fmtLen(it.H, lang, unit) + (ops ? ' · ' + tr(lang, 'openingsCount', { list: ops }) : '')
    };
  }
  return {
    title: tr(lang, 'slabLabel', { mix: fmtRatio(it.mix, lang), t: unit === 'm' ? fmtNum(it.t, lang) + ' ' + tr(lang, 'u_mmShort') : fmtInch(it.t / 25.4, lang) }),
    dims: fmtLen(it.L, lang, unit) + ' × ' + fmtLen(it.W, lang, unit)
  };
}
