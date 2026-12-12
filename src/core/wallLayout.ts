// Exact brick-by-brick layout of one wall face, in mm (x from left end, y up from floor).
// Stretcher bond: every course is a run of stretchers, alternate courses shifted half a brick.
// Used by both the 3D preview and the SVG elevation, so both draw exactly the entered wall.
import type { Assumptions } from './assumptions';
import { wallThicknessMm, wythes } from './estimate';
import type { Opening, WallItem } from './types';

export interface Rect { x: number; y: number; w: number; h: number }

export interface WallLayout {
  L: number;
  H: number;
  T: number; // built thickness
  joint: number;
  wythes: number;
  wytheDepth: number;
  bricks: Rect[];
  mortar: Rect[];
  openings: Rect[];
  fits: boolean; // false when the openings don't fit side by side
}

/** Openings in entry order, spaced evenly along the wall, each at its sill height. */
export function placeOpenings(L: number, H: number, ops: Opening[]): { rects: Rect[]; fits: boolean } {
  const list: Opening[] = [];
  for (const o of ops) for (let i = 0; i < Math.max(0, Math.floor(o.count)); i++) list.push(o);
  const total = list.reduce((s, o) => s + Math.min(o.w, L), 0);
  const fits = total <= L + 1e-6;
  const gap = fits ? (L - total) / (list.length + 1) : 0;
  const rects: Rect[] = [];
  let x = gap;
  for (const o of list) {
    const w = Math.min(o.w, L);
    const h = Math.min(o.h, H);
    const y = Math.max(0, Math.min(o.sill, H - h));
    rects.push({ x: Math.min(x, L - w), y, w, h });
    x += w + gap;
  }
  return { rects, fits };
}

/** a − b as up to four rectangles. */
export function subtract(a: Rect, b: Rect): Rect[] {
  const ax2 = a.x + a.w, ay2 = a.y + a.h, bx2 = b.x + b.w, by2 = b.y + b.h;
  if (b.x >= ax2 || bx2 <= a.x || b.y >= ay2 || by2 <= a.y) return [a];
  const out: Rect[] = [];
  if (b.x > a.x) out.push({ x: a.x, y: a.y, w: b.x - a.x, h: a.h });
  if (bx2 < ax2) out.push({ x: bx2, y: a.y, w: ax2 - bx2, h: a.h });
  const mx = Math.max(a.x, b.x), mx2 = Math.min(ax2, bx2);
  if (b.y > a.y) out.push({ x: mx, y: a.y, w: mx2 - mx, h: b.y - a.y });
  if (by2 < ay2) out.push({ x: mx, y: by2, w: mx2 - mx, h: ay2 - by2 });
  return out;
}

function cut(rects: Rect[], holes: Rect[]): Rect[] {
  let cur = rects;
  for (const h of holes) cur = cur.flatMap((r) => subtract(r, h));
  return cur.filter((r) => r.w > 0.5 && r.h > 0.5);
}

export function layoutWall(w: WallItem, a: Assumptions): WallLayout {
  const L = w.L, H = w.H, j = a.joint;
  const T = wallThicknessMm(w.thick, a);
  const n = wythes(w.thick);
  const { rects: openings, fits } = placeOpenings(L, H, w.openings);
  const bricks: Rect[] = [];
  const pitchX = a.brickL + j, pitchY = a.brickH + j;
  for (let i = 0, y = 0; y < H - 0.5; i++, y += pitchY) {
    const h = Math.min(a.brickH, H - y);
    const off = i % 2 ? pitchX / 2 : 0;
    for (let x = -off; x < L - 0.5; x += pitchX) {
      const x0 = Math.max(0, x), x1 = Math.min(L, x + a.brickL);
      if (x1 - x0 > 0.5) bricks.push({ x: x0, y, w: x1 - x0, h });
    }
  }
  return {
    L, H, T, joint: j, wythes: n,
    wytheDepth: (T - (n - 1) * j) / n,
    bricks: cut(bricks, openings),
    mortar: cut([{ x: 0, y: 0, w: L, h: H }], openings),
    openings,
    fits
  };
}
