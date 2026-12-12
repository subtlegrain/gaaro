// The quote a house owner receives: itemised, in रु, dated in BS. Plain text reads well in Viber/WhatsApp.
import type { Assumptions } from './assumptions';
import { fmtBs, todayBs } from './bsdate';
import { describeItem } from './describe';
import { costJob } from './estimate';
import { fmtMoney, fmtNum, type Lang } from './format';
import { tr, type Key } from './i18n';
import type { Settings } from './state';
import type { Job, Prices } from './types';

export interface QuoteLine { label: string; qty: string; rate: string; amount: string; amountPaisa: number }

export interface Quote {
  title: string;
  owner: string;
  mistri: string;
  date: string;
  works: { title: string; dims: string }[];
  lines: QuoteLine[];
  total: string;
  totalPaisa: number;
  disclaimer: string;
  lang: Lang;
}

export function buildQuote(job: Job, prices: Prices, a: Assumptions, settings: Settings, now = new Date()): Quote {
  const lang = settings.lang;
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  const { order, costing } = costJob(job, prices, a);
  const lines: QuoteLine[] = costing.lines.map((l) => {
    let qty: string;
    if (l.key === 'sand' || l.key === 'aggregate') {
      const cft = l.key === 'sand' ? order.sandCft : order.aggCft;
      qty = `${fmtNum(l.qty, lang, 2)} ${t(('u_' + l.unit) as Key)} (${fmtNum(cft, lang, 1)} ${t('u_cft')})`;
    } else {
      qty = `${fmtNum(l.qty, lang, 1)} ${t(('u_' + l.unit) as Key)}`;
    }
    return {
      label: t(l.key === 'bricks' ? 'bricks' : l.key),
      qty,
      rate: l.rate > 0 ? fmtMoney(l.rate, lang) : '—',
      amount: l.rate > 0 ? fmtMoney(l.amount, lang) : '—',
      amountPaisa: l.amount
    };
  });
  return {
    title: job.name,
    owner: job.owner,
    mistri: [settings.mistriName, settings.mistriPhone].filter(Boolean).join(', '),
    date: fmtBs(todayBs(now), lang),
    works: job.items.map((it) => describeItem(it, lang, settings.unit)),
    lines,
    total: fmtMoney(costing.total, lang),
    totalPaisa: costing.total,
    disclaimer: t('disclaimer'),
    lang
  };
}

export function quoteText(q: Quote): string {
  const t = (k: Key) => tr(q.lang, k);
  const out: string[] = [];
  out.push(`${t('quote')} — ${q.title}`);
  out.push(`${t('date')}: ${q.date}`);
  if (q.owner) out.push(`${t('quoteFor')}: ${q.owner}`);
  if (q.mistri) out.push(`${t('quoteBy')}: ${q.mistri}`);
  out.push('');
  out.push(`${t('works')}:`);
  q.works.forEach((w, i) => out.push(`${fmtNum(i + 1, q.lang)}. ${w.title} — ${w.dims}`));
  out.push('');
  out.push(`${t('materials')}:`);
  for (const l of q.lines) out.push(l.rate === '—' ? `• ${l.label}: ${l.qty}` : `• ${l.label}: ${l.qty} × ${l.rate} = ${l.amount}`);
  out.push('');
  out.push(`${t('total')}: ${q.total}`);
  out.push('');
  out.push(q.disclaimer);
  return out.join('\n');
}
