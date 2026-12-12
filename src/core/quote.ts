// The cost estimate a house owner receives: letterhead, itemised रु, BS date, how long the
// rates hold, the basis of the numbers and what is not included. Plain text reads well in Viber/WhatsApp.
import type { Assumptions } from './assumptions';
import { fmtBs, todayBs } from './bsdate';
import { describeItem, fmtRatio } from './describe';
import { costJob } from './estimate';
import { fmtMoney, fmtNum, toDevanagari, type Lang } from './format';
import { tr, type Key } from './i18n';
import type { Settings } from './state';
import type { Job, Prices } from './types';

export const VALID_DAYS = 15;

export interface QuoteLine { label: string; qty: string; rate: string; amount: string; amountPaisa: number }

export interface Quote {
  title: string;
  owner: string;
  mistriName: string;
  mistriPhone: string;
  date: string;
  validUntil: string; // full sentence
  works: { title: string; dims: string }[];
  lines: QuoteLine[];
  materialTotal: string;
  labourTotal: string;
  total: string;
  totalPaisa: number;
  basis: string;
  exclusions: string;
  disclaimer: string;
  lang: Lang;
}

/** Phone numbers in the same digits as the rest of the page. */
export function fmtPhone(p: string, lang: Lang): string {
  const s = p.trim();
  return lang === 'ne' ? toDevanagari(s) : s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
}

/** "इँटा २३०×११०×५५ मिमि · गारो मसला १:६ · प्लास्टर १:४ · ५% खेर जोडिएको" from the real values used. */
export function basisLine(job: Job, a: Assumptions, lang: Lang): string {
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  const n = (x: number) => fmtNum(x, lang, 1);
  const parts: string[] = [];
  const walls = job.items.filter((i) => i.kind === 'wall');
  const plasters = job.items.filter((i) => i.kind === 'plaster');
  const ratios = (xs: number[]) => [...new Set(xs)].sort((p, q) => p - q).map((r) => fmtRatio([1, r], lang)).join(', ');
  if (walls.length) {
    parts.push(t('basisBrick', { l: n(a.brickL), w: n(a.brickW), h: n(a.brickH) }));
    parts.push(t('basisWallMortar', { r: ratios(walls.map((w) => (w as { mortarSand: number }).mortarSand)) }));
  }
  if (plasters.length) parts.push(t('basisPlaster', { r: ratios(plasters.map((p) => (p as { mortarSand: number }).mortarSand)) }));
  parts.push(
    a.brickWastePct === a.materialWastePct || !walls.length
      ? t('basisWaste', { n: n(walls.length ? a.brickWastePct : a.materialWastePct) })
      : t('basisWaste2', { b: n(a.brickWastePct), m: n(a.materialWastePct) })
  );
  return parts.join(' · ');
}

export function buildQuote(job: Job, prices: Prices, a: Assumptions, settings: Settings, now = new Date()): Quote {
  const lang = settings.lang;
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  const { order, costing } = costJob(job, prices, a);
  const lines: QuoteLine[] = costing.lines.map((l) => {
    let qty: string;
    if (l.key === 'sand' || l.key === 'aggregate') {
      const cft = l.key === 'sand' ? order.sandCft : order.aggCft;
      qty = l.unit === 'tipper'
        ? `${fmtNum(l.qty, lang, 2)} ${t('u_tipper')} (${fmtNum(cft, lang, 1)} ${t('u_cft')})`
        : `${fmtNum(l.qty, lang, 1)} ${t('u_cft')}`;
    } else {
      qty = `${fmtNum(l.qty, lang, l.unit === 'thousand' ? 3 : 1)} ${t(('u_' + l.unit) as Key)}`;
    }
    return {
      label: t(l.key === 'bricks' ? 'bricks' : l.key),
      qty,
      rate: l.rate > 0 ? fmtMoney(l.rate, lang) : '—',
      amount: l.rate > 0 ? fmtMoney(l.amount, lang) : '—',
      amountPaisa: l.amount
    };
  });
  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + VALID_DAYS, 12);
  return {
    title: job.name,
    owner: job.owner,
    mistriName: settings.mistriName.trim(),
    mistriPhone: fmtPhone(settings.mistriPhone, lang),
    date: fmtBs(todayBs(now), lang),
    validUntil: t('validUntil', { date: fmtBs(todayBs(until), lang) }),
    works: job.items.map((it) => describeItem(it, lang, settings.unit)),
    lines,
    materialTotal: fmtMoney(costing.materialTotal, lang),
    labourTotal: fmtMoney(costing.labourTotal, lang),
    total: fmtMoney(costing.total, lang),
    totalPaisa: costing.total,
    basis: basisLine(job, a, lang),
    exclusions: t('exclusions'),
    disclaimer: t('disclaimer'),
    lang
  };
}

export function quoteText(q: Quote): string {
  const t = (k: Key) => tr(q.lang, k);
  const out: string[] = [];
  if (q.mistriName || q.mistriPhone) out.push([q.mistriName, q.mistriPhone].filter(Boolean).join(' · '));
  out.push(`${t('quote')} — ${q.title}`);
  out.push(`${t('date')}: ${q.date}`);
  if (q.owner) out.push(`${t('quoteFor')}: ${q.owner}`);
  out.push('');
  out.push(`${t('works')}:`);
  q.works.forEach((w, i) => out.push(`${fmtNum(i + 1, q.lang)}. ${w.title} — ${w.dims}`));
  out.push('');
  out.push(`${t('materials')}:`);
  for (const l of q.lines) out.push(l.rate === '—' ? `• ${l.label}: ${l.qty}` : `• ${l.label}: ${l.qty} × ${l.rate} = ${l.amount}`);
  out.push('');
  out.push(`${t('materialTotal')}: ${q.materialTotal}`);
  out.push(`${t('labourTotal')}: ${q.labourTotal}`);
  out.push(`${t('total')}: ${q.total}`);
  out.push('');
  out.push(q.validUntil);
  out.push(`${t('basisTitle')}: ${q.basis}`);
  out.push(q.exclusions);
  out.push(q.disclaimer);
  return out.join('\n');
}
