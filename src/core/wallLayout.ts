// Exact brick-by-brick layout of one wall face, in mm (x from left end, y up from floor).
// ½-brick (4") walls: stretcher bond, alternate courses shifted half a brick.
// 1-brick and thicker walls: English bond — stretcher courses alternate with header courses
// (bricks laid across the wall, face = brick width), with a queen closer after the first header
// so vertical joints never line up.
// Used by both the 3D preview and the SVG elevation, so both draw exactly the entered wall.
import type { Assumptions } from './assumptions';
import { wallThicknessMm, wythes } from './estimate';
import type { Opening, WallItem } from './types';

export interface Rect { x: number; y: number; w: number; h: number; header?: boolean; c?: number /* course index from the floor */ }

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
  courses: number;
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
  if (b.x > a.x) out.push({ ...a, x: a.x, y: a.y, w: b.x - a.x, h: a.h });
  if (bx2 < ax2) out.push({ ...a, x: bx2, y: a.y, w: ax2 - bx2, h: a.h });
  const mx = Math.max(a.x, b.x), mx2 = Math.min(ax2, bx2);
  if (b.y > a.y) out.push({ ...a, x: mx, y: a.y, w: mx2 - mx, h: b.y - a.y });
  if (by2 < ay2) out.push({ ...a, x: mx, y: by2, w: mx2 - mx, h: ay2 - by2 });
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
  const english = n >= 2;
  let c = 0;
  const run = (y: number, h: number, start: number, len: number, pitch: number, header: boolean) => {
    for (let x = start; x < L - 0.5; x += pitch) {
      const x0 = Math.max(0, x), x1 = Math.min(L, x + len);
      if (x1 - x0 > 0.5) bricks.push(header ? { x: x0, y, w: x1 - x0, h, header: true, c } : { x: x0, y, w: x1 - x0, h, c });
    }
  };
  for (let i = 0, y = 0; y < H - 0.5; i++, y += pitchY) {
    c = i;
    const h = Math.min(a.brickH, H - y);
    if (!english) { run(y, h, i % 2 ? -pitchX / 2 : 0, a.brickL, pitchX, false); continue; }
    if (i % 2 === 0) { run(y, h, 0, a.brickL, pitchX, false); continue; }
    // header course: header, queen closer (half a header), then headers
    const qc = (a.brickW - j) / 2;
    const first = Math.min(a.brickW, L);
    bricks.push({ x: 0, y, w: first, h, header: true, c });
    const qx = a.brickW + j;
    if (qx < L - 0.5) bricks.push({ x: qx, y, w: Math.min(qc, L - qx), h, header: true, c });
    run(y, h, qx + qc + j, a.brickW, a.brickW + j, true);
  }
  return {
    L, H, T, joint: j, wythes: n,
    wytheDepth: (T - (n - 1) * j) / n,
    bricks: cut(bricks, openings),
    mortar: cut([{ x: 0, y: 0, w: L, h: H }], openings),
    openings,
    fits,
    courses: Math.ceil(H / pitchY - 1e-9)
  };
}
