// Draws the quote as a PNG for WhatsApp/Viber. Same content as the text summary.
import type { Quote } from '../core/quote';
import type { WallLayout } from '../core/wallLayout';
import { tr } from '../core/i18n';

const W = 1080;
const FONT = "'Noto Sans Devanagari', system-ui, sans-serif";

export async function quotePng(q: Quote, walls: { n: string; layout: WallLayout }[]): Promise<{ blob: Blob | null; url: string }> {
  try {
    await Promise.all([document.fonts?.load(`400 36px ${FONT}`), document.fonts?.load(`700 36px ${FONT}`)]);
  } catch { /* fonts API missing: system font is fine */ }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = 4000;
  const g = c.getContext('2d')!;
  const t = (k: Parameters<typeof tr>[1]) => tr(q.lang, k);
  const P = 56;
  g.fillStyle = '#fffaf1';
  g.fillRect(0, 0, W, c.height);

  // header band
  g.fillStyle = '#8e3418';
  g.fillRect(0, 0, W, 170);
  g.fillStyle = '#fff';
  g.font = `700 40px ${FONT}`;
  g.fillText(t('quote'), P, 70);
  g.font = `700 52px ${FONT}`;
  fitText(g, q.title, P, 138, W - 2 * P);
  let y = 230;
  g.fillStyle = '#23180f';
  g.font = `400 34px ${FONT}`;
  const meta = [`${t('date')}: ${q.date}`];
  if (q.owner) meta.push(`${t('quoteFor')}: ${q.owner}`);
  if (q.mistri) meta.push(`${t('quoteBy')}: ${q.mistri}`);
  for (const m of meta) { fitText(g, m, P, y, W - 2 * P); y += 50; }

  // works
  y += 20;
  y = heading(g, t('works'), y, P);
  g.font = `400 30px ${FONT}`;
  q.works.forEach((w, i) => {
    g.font = `700 34px ${FONT}`;
    y = wrap(g, `${toNum(i + 1, q)}. ${w.title}`, P, y, W - 2 * P, 46);
    g.font = `400 31px ${FONT}`;
    g.fillStyle = '#5b4b3c';
    y = wrap(g, w.dims, P + 44, y, W - 2 * P - 44, 42);
    g.fillStyle = '#23180f';
    y += 8;
  });

  // wall drawings, to scale within each box
  if (walls.length) {
    y += 10;
    const shown = walls.slice(0, 3);
    const gap = 24;
    const bw = (W - 2 * P - gap * (shown.length - 1)) / shown.length;
    const bh = 220;
    shown.forEach((w, i) => {
      const x0 = P + i * (bw + gap);
      const s = Math.min((bw - 20) / w.layout.L, (bh - 20) / w.layout.H);
      const dx = x0 + (bw - w.layout.L * s) / 2, dy = y + (bh - w.layout.H * s) / 2;
      g.fillStyle = '#cfc6b6';
      for (const r of w.layout.mortar) g.fillRect(dx + r.x * s, dy + (w.layout.H - r.y - r.h) * s, r.w * s, r.h * s);
      g.fillStyle = '#a4482a';
      for (const r of w.layout.bricks) g.fillRect(dx + r.x * s, dy + (w.layout.H - r.y - r.h) * s, Math.max(0.6, r.w * s - 0.3), Math.max(0.6, r.h * s - 0.3));
      g.fillStyle = '#23180f';
      g.font = `700 30px ${FONT}`;
      g.fillText(w.n, x0, y + bh + 30);
    });
    y += bh + 100;
  }

  // materials table
  y += 10;
  y = heading(g, t('materials'), y, P);
  for (const l of q.lines) {
    g.font = `700 36px ${FONT}`;
    g.fillStyle = '#23180f';
    g.fillText(l.label, P, y);
    g.textAlign = 'right';
    g.fillText(l.amount, W - P, y);
    g.textAlign = 'left';
    g.font = `400 30px ${FONT}`;
    g.fillStyle = '#5b4b3c';
    y = wrap(g, l.rate === '—' ? l.qty : `${l.qty} × ${l.rate}`, P, y + 44, W - 2 * P, 40);
    g.strokeStyle = '#d9c9b3';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(P, y - 14); g.lineTo(W - P, y - 14); g.stroke();
    y += 30;
  }

  // total
  g.fillStyle = '#23180f';
  g.fillRect(P, y, W - 2 * P, 100);
  g.fillStyle = '#fff';
  g.font = `700 36px ${FONT}`;
  g.fillText(t('total'), P + 28, y + 64);
  g.font = `700 48px ${FONT}`;
  g.textAlign = 'right';
  g.fillText(q.total, W - P - 28, y + 68);
  g.textAlign = 'left';
  y += 150;

  g.fillStyle = '#fff7d6';
  g.fillRect(P, y - 46, W - 2 * P, 70);
  g.fillStyle = '#23180f';
  g.font = `700 27px ${FONT}`;
  g.textAlign = 'center';
  fitText(g, q.disclaimer, W / 2, y, W - 2 * P - 20);
  g.textAlign = 'left';
  y += 60;

  const out = document.createElement('canvas');
  out.width = W;
  out.height = Math.min(c.height, y);
  out.getContext('2d')!.drawImage(c, 0, 0);
  const url = out.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((res) => { try { out.toBlob(res, 'image/png'); } catch { res(null); } });
  return { blob, url };
}

function toNum(n: number, q: Quote) {
  return q.lang === 'ne' ? String(n).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]) : String(n);
}

function heading(g: CanvasRenderingContext2D, text: string, y: number, P: number) {
  g.fillStyle = '#8e3418';
  g.font = `700 34px ${FONT}`;
  g.fillText(text, P, y);
  g.fillRect(P, y + 14, 80, 5);
  g.fillStyle = '#23180f';
  return y + 62;
}

function fitText(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number) {
  g.fillText(s, x, y, max);
}

function wrap(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, lh: number): number {
  const words = s.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > max && line) {
      g.fillText(line, x, y);
      y += lh;
      line = w;
    } else line = test;
  }
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}
