// Draws the cost estimate as a PNG for WhatsApp/Viber. Same content as the text summary,
// plus each wall drawn to scale with its dimension lines.
import type { Quote } from '../core/quote';
import type { WallLayout } from '../core/wallLayout';
import { tr, type Key } from '../core/i18n';
import { fmtNum } from '../core/format';

const W = 1080;
const FONT = "'Noto Sans Devanagari', system-ui, sans-serif";
const INK = '#23180f', MUTED = '#5b4b3c', BRICK = '#8e3418';

export interface QuoteWall { n: number; title: string; dims: string; length: string; height: string; layout: WallLayout }

export async function quotePng(q: Quote, walls: QuoteWall[]): Promise<{ blob: Blob | null; url: string }> {
  try {
    await Promise.all([document.fonts?.load(`400 36px ${FONT}`), document.fonts?.load(`700 36px ${FONT}`)]);
  } catch { /* fonts API missing: system font is fine */ }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = 6000;
  const g = c.getContext('2d')!;
  const t = (k: Key) => tr(q.lang, k);
  const P = 56;
  g.fillStyle = '#fffaf1';
  g.fillRect(0, 0, W, c.height);

  // letterhead: the mistri, then what this is
  const hasHead = !!(q.mistriName || q.mistriPhone);
  const bandH = hasHead ? 210 : 150;
  g.fillStyle = BRICK;
  g.fillRect(0, 0, W, bandH);
  g.fillStyle = '#fff';
  let y = 74;
  if (hasHead) {
    g.font = `700 50px ${FONT}`;
    g.fillText(q.mistriName || q.mistriPhone, P, y, W - 2 * P);
    if (q.mistriName && q.mistriPhone) {
      g.font = `400 36px ${FONT}`;
      g.textAlign = 'right';
      g.fillText('☎ ' + q.mistriPhone, W - P, y);
      g.textAlign = 'left';
    }
    y += 52;
    g.fillRect(P, y - 22, W - 2 * P, 2);
    y += 40;
  } else y += 10;
  g.font = `700 40px ${FONT}`;
  g.fillText(`${t('quote')} — ${q.title}`, P, y, W - 2 * P);
  y = bandH + 60;
  g.fillStyle = INK;
  g.font = `400 34px ${FONT}`;
  g.fillText(`${t('date')}: ${q.date}`, P, y);
  if (q.owner) { g.textAlign = 'right'; g.fillText(`${t('quoteFor')}: ${q.owner}`, W - P, y, W / 2 - P); g.textAlign = 'left'; }
  y += 62;

  // works, each wall with its drawing
  y = heading(g, t('works'), y, P);
  q.works.forEach((w, i) => {
    g.fillStyle = INK;
    g.font = `700 34px ${FONT}`;
    y = wrap(g, `${fmtNum(i + 1, q.lang)}. ${w.title}`, P, y, W - 2 * P, 46);
    g.font = `400 31px ${FONT}`;
    g.fillStyle = MUTED;
    y = wrap(g, w.dims, P + 44, y, W - 2 * P - 44, 42);
    const wall = walls.find((x) => x.n === i);
    if (wall && walls.indexOf(wall) < 6) y = drawWall(g, wall, P + 44, y + 6, W - 2 * P - 44) + 18;
    y += 10;
  });

  // materials
  y += 10;
  y = heading(g, t('materials'), y, P);
  for (const l of q.lines) {
    g.font = `700 36px ${FONT}`;
    g.fillStyle = INK;
    g.fillText(l.label, P, y);
    g.textAlign = 'right';
    g.fillText(l.amount, W - P, y);
    g.textAlign = 'left';
    g.font = `400 30px ${FONT}`;
    g.fillStyle = MUTED;
    y = wrap(g, l.rate === '—' ? l.qty : `${l.qty} × ${l.rate}`, P, y + 44, W - 2 * P, 40);
    g.fillStyle = '#d9c9b3';
    g.fillRect(P, y - 16, W - 2 * P, 2);
    y += 30;
  }
  g.font = `400 32px ${FONT}`;
  for (const [k, v] of [[t('materialTotal'), q.materialTotal], [t('labourTotal'), q.labourTotal]] as const) {
    g.fillStyle = INK;
    g.fillText(k, P, y);
    g.textAlign = 'right';
    g.fillText(v, W - P, y);
    g.textAlign = 'left';
    y += 48;
  }

  // total
  g.fillStyle = INK;
  g.fillRect(P, y, W - 2 * P, 100);
  g.fillStyle = '#fff';
  g.font = `700 36px ${FONT}`;
  g.fillText(t('total'), P + 28, y + 64);
  g.font = `700 50px ${FONT}`;
  g.textAlign = 'right';
  g.fillText(q.total, W - P - 28, y + 68);
  g.textAlign = 'left';
  y += 160;

  // validity, basis, exclusions
  g.fillStyle = BRICK;
  g.font = `700 32px ${FONT}`;
  y = wrap(g, q.validUntil, P, y, W - 2 * P, 44);
  g.fillStyle = INK;
  g.font = `400 28px ${FONT}`;
  y = wrap(g, `${t('basisTitle')}: ${q.basis}`, P, y + 6, W - 2 * P, 38);
  y = wrap(g, q.exclusions, P, y + 6, W - 2 * P, 38);
  y += 30;

  g.fillStyle = '#fff7d6';
  g.fillRect(P, y - 46, W - 2 * P, 70);
  g.fillStyle = INK;
  g.font = `700 27px ${FONT}`;
  g.textAlign = 'center';
  g.fillText(q.disclaimer, W / 2, y, W - 2 * P - 20);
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

/** Front elevation to scale with length and height dimension lines. Returns the y below it. */
function drawWall(g: CanvasRenderingContext2D, w: QuoteWall, x: number, y: number, maxW: number): number {
  const l = w.layout;
  const dimPad = 64;
  const boxW = maxW - dimPad, boxH = 300;
  const s = Math.min(boxW / l.L, boxH / l.H);
  const ww = l.L * s, wh = l.H * s;
  const ox = x + dimPad, oy = y;
  const Y = (yy: number, h: number) => oy + (l.H - yy - h) * s;
  g.fillStyle = '#cfc6b6';
  for (const r of l.mortar) g.fillRect(ox + r.x * s, Y(r.y, r.h), r.w * s, r.h * s);
  g.fillStyle = '#a4482a';
  for (const r of l.bricks) g.fillRect(ox + r.x * s, Y(r.y, r.h), Math.max(0.6, r.w * s - 0.35), Math.max(0.6, r.h * s - 0.35));
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.setLineDash([8, 6]);
  for (const r of l.openings) g.strokeRect(ox + r.x * s, Y(r.y, r.h), r.w * s, r.h * s);
  g.setLineDash([]);
  // length below
  const by = oy + wh + 24;
  line(g, ox, by, ox + ww, by); line(g, ox, by - 10, ox, by + 10); line(g, ox + ww, by - 10, ox + ww, by + 10);
  g.fillStyle = INK;
  g.font = `700 28px ${FONT}`;
  g.textAlign = 'center';
  g.fillText(w.length, ox + ww / 2, by + 38);
  // height at the left
  const lx = ox - 24;
  line(g, lx, oy, lx, oy + wh); line(g, lx - 10, oy, lx + 10, oy); line(g, lx - 10, oy + wh, lx + 10, oy + wh);
  g.save();
  g.translate(lx - 14, oy + wh / 2);
  g.rotate(-Math.PI / 2);
  g.fillText(w.height, 0, 0);
  g.restore();
  g.textAlign = 'left';
  return by + 50;
}

function line(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

function heading(g: CanvasRenderingContext2D, text: string, y: number, P: number) {
  g.fillStyle = BRICK;
  g.font = `700 34px ${FONT}`;
  g.fillText(text, P, y);
  g.fillRect(P, y + 14, 80, 5);
  g.fillStyle = INK;
  return y + 62;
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
