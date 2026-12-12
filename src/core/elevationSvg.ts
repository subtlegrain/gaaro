// Front elevation as an SVG string: the no-WebGL fallback, also printable.
import type { WallLayout } from './wallLayout';

const f = (n: number) => Math.round(n * 10) / 10;

export function elevationSvg(l: WallLayout, labels: { length: string; height: string; title: string }): string {
  const pad = Math.max(l.L, l.H) * 0.08 + 120;
  const W = l.L + pad * 1.6, Hh = l.H + pad * 1.6;
  const ox = pad, oy = pad * 0.4;
  const Y = (y: number, h: number) => f(oy + l.H - y - h);
  const font = Math.max(80, Math.max(l.L, l.H) * 0.045);
  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(Hh)}" role="img" aria-label="${esc(labels.title)}" data-testid="elevation-svg">`);
  for (const r of l.mortar) parts.push(`<rect class="m" x="${f(ox + r.x)}" y="${Y(r.y, r.h)}" width="${f(r.w)}" height="${f(r.h)}" fill="#cfc6b6"/>`);
  for (const r of l.bricks) parts.push(`<rect class="b" x="${f(ox + r.x)}" y="${Y(r.y, r.h)}" width="${f(r.w)}" height="${f(r.h)}" fill="#a4482a"/>`);
  for (const r of l.openings)
    parts.push(`<rect class="o" x="${f(ox + r.x)}" y="${Y(r.y, r.h)}" width="${f(r.w)}" height="${f(r.h)}" fill="none" stroke="#23180f" stroke-width="${f(font * 0.12)}" stroke-dasharray="${f(font * 0.4)}"/>`);
  const sw = f(font * 0.1);
  const by = f(oy + l.H + font * 1.1);
  parts.push(`<path d="M${f(ox)} ${by}H${f(ox + l.L)}M${f(ox)} ${f(by - font * 0.4)}v${f(font * 0.8)}M${f(ox + l.L)} ${f(by - font * 0.4)}v${f(font * 0.8)}" stroke="#23180f" stroke-width="${sw}"/>`);
  parts.push(`<text x="${f(ox + l.L / 2)}" y="${f(by + font * 1.2)}" font-size="${f(font)}" text-anchor="middle" fill="#23180f" font-weight="700">${esc(labels.length)}</text>`);
  const lx = f(ox - font * 1.1);
  parts.push(`<path d="M${lx} ${f(oy)}V${f(oy + l.H)}M${f(lx - font * 0.4)} ${f(oy)}h${f(font * 0.8)}M${f(lx - font * 0.4)} ${f(oy + l.H)}h${f(font * 0.8)}" stroke="#23180f" stroke-width="${sw}"/>`);
  parts.push(`<text x="${f(lx - font * 0.6)}" y="${f(oy + l.H / 2)}" font-size="${f(font)}" text-anchor="middle" fill="#23180f" font-weight="700" transform="rotate(-90 ${f(lx - font * 0.6)} ${f(oy + l.H / 2)})">${esc(labels.height)}</text>`);
  parts.push('</svg>');
  return parts.join('');
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** Decides what to draw. Kept pure so the WebGL-absent path is testable. */
export function previewMode(hasWebGL: boolean): '3d' | 'svg' {
  return hasWebGL ? '3d' : 'svg';
}
