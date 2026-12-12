// One place for every number the user sees: Devanagari digits, lakh/crore grouping, paisa money.
export type Lang = 'ne' | 'en';

const DEV = '०१२३४५६७८९';

export function toDevanagari(s: string): string {
  return s.replace(/[0-9]/g, (d) => DEV[Number(d)]);
}

/** Accepts ASCII or Devanagari digits; returns ASCII. */
export function toAsciiDigits(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)));
}

/** Groups an integer string the South-Asian way: 1,23,45,678 */
export function groupLakh(intDigits: string): string {
  const neg = intDigits.startsWith('-');
  const d = neg ? intDigits.slice(1) : intDigits;
  if (d.length <= 3) return (neg ? '-' : '') + d;
  const last3 = d.slice(-3);
  let rest = d.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return (neg ? '-' : '') + parts.join(',') + ',' + last3;
}

/** Number with fixed max decimals (trailing zeros trimmed), lakh-grouped, in the language's digits. */
export function fmtNum(n: number, lang: Lang, maxDecimals = 0): string {
  if (!Number.isFinite(n)) return lang === 'ne' ? '–' : '–';
  const fixed = Math.abs(n).toFixed(maxDecimals);
  let [i, f] = fixed.split('.');
  if (f) f = f.replace(/0+$/, '');
  const sign = n < 0 && Number(fixed) !== 0 ? '-' : '';
  const s = sign + groupLakh(i) + (f ? '.' + f : '');
  return lang === 'ne' ? toDevanagari(s) : s;
}

/** Money is always integer paisa. Shows rupees; paisa only when non-zero. */
export function fmtMoney(paisa: number, lang: Lang): string {
  const p = Math.round(paisa);
  const neg = p < 0;
  const abs = Math.abs(p);
  const rs = Math.floor(abs / 100);
  const ps = abs % 100;
  let s = groupLakh(String(rs));
  if (ps) s += '.' + String(ps).padStart(2, '0');
  if (lang === 'ne') s = toDevanagari(s);
  return (neg ? '-' : '') + (lang === 'ne' ? 'रु ' : 'Rs ') + s;
}

/** Parses a user-typed rupee amount ("1,250.50", "१२५०") to integer paisa. Empty/invalid → null. */
export function parseRupeesToPaisa(input: string): number | null {
  const n = parseLooseNumber(input);
  if (n === null || n < 0) return null;
  return Math.round(n * 100);
}

/** Parses "1,23,456.5" or Devanagari digits. Empty/invalid → null. */
export function parseLooseNumber(input: string): number | null {
  const s = toAsciiDigits(String(input)).replace(/[,\s]/g, '').replace(/।/g, '.');
  if (s === '' || s === '.' || s === '-') return null;
  if (!/^-?\d*\.?\d*$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
