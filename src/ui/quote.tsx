import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Icon } from './icons';
import { currentJob } from '../core/state';
import { buildQuote, quoteText } from '../core/quote';
import { layoutWall } from '../core/wallLayout';
import { describeItem, fmtLen } from '../core/describe';
import type { WallItem } from '../core/types';
import { quotePng } from './quoteCanvas';
import { copyText, shareQuote } from './share';

export function QuoteSheet({ onClose }: { onClose: () => void }) {
  const { s, t, lang, a, toast } = useApp();
  const job = currentJob(s);
  const q = useMemo(() => (job ? buildQuote(job, s.prices, a, s.settings) : null), [job, s.prices, a, s.settings]);
  const text = q ? quoteText(q) : '';
  const [img, setImg] = useState<{ blob: Blob | null; url: string } | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!q || !job) return;
    let alive = true;
    const walls = job.items
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => it.kind === 'wall')
      .map(({ it, i }) => {
        const d = describeItem(it, lang, s.settings.unit);
        return { n: i, title: d.title, dims: d.dims, length: fmtLen(it.L, lang, s.settings.unit), height: fmtLen((it as WallItem).H, lang, s.settings.unit), layout: layoutWall(it as WallItem, a) };
      });
    quotePng(q, walls).then((r) => alive && setImg(r)).catch(() => alive && setImg(null));
    return () => { alive = false; };
  }, [q]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!q || !job) return null;
  const fname = (job.name || 'quote').replace(/[^\p{L}\p{N}]+/gu, '-') + '.png';
  return (
    <div class="sheet quote-sheet" role="dialog" aria-modal="true" aria-label={t('quote')} data-testid="quote">
      <div class="sheet-head">
        <div><b>{t('quote')}</b><small>{q.title} · {q.date}</small></div>
        <button class="btn sm" onClick={onClose} data-testid="close-quote"><Icon n="close" size={18} /> {t('close')}</button>
      </div>
      <div class="quote-body">
        {img ? <img class="quote-img" src={img.url} alt={t('quote') + ' — ' + q.title} data-testid="quote-img" /> : <p class="loading-q">…</p>}
        <div class="row">
          <button class="btn primary" data-testid="share"
            onClick={async () => {
              const r = await shareQuote(img?.blob ?? null, text, fname);
              if (r === 'copied') toast(t('copied'));
              else if (r === 'none') setNote(t('shareFallback'));
              else toast(t('shared'));
            }}>
            <Icon n="share" /> {t('share')}
          </button>
          <button class="btn" onClick={() => { try { window.print(); } catch { /* blocked */ } }}><Icon n="print" /> {t('print')}</button>
        </div>
        {note && <p class="warn">{note}</p>}
        <h3>{t('quoteText')}</h3>
        <pre class="quote-text" data-testid="quote-text">{text}</pre>
        <button class="btn wide" data-testid="copy" onClick={async () => toast((await copyText(text)) ? t('copied') : t('shareFallback'))}>
          <Icon n="copy" /> {t('copy')}
        </button>
      </div>
      <div class="print-only">
        {img && <img src={img.url} alt="" />}
      </div>
    </div>
  );
}
