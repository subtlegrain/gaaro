import { describe, it, expect } from 'vitest';
import { layoutWall, placeOpenings, subtract } from '../src/core/wallLayout';
import { elevationSvg, previewMode } from '../src/core/elevationSvg';
import { DEFAULT_ASSUMPTIONS as A } from '../src/core/assumptions';
import { ftInToMm } from '../src/core/units';
import { estimateWall } from '../src/core/estimate';
import type { WallItem } from '../src/core/types';

const door = { id: 'd', preset: 'door', w: ftInToMm(3, 0), h: ftInToMm(7, 0), sill: 0, count: 1 };
const wall: WallItem = { id: 'w', kind: 'wall', L: ftInToMm(10, 0), H: ftInToMm(9, 0), thick: 'one', mortarSand: 6, openings: [door] };

const area = (rs: { w: number; h: number }[]) => rs.reduce((s, r) => s + r.w * r.h, 0);

describe('wall layout', () => {
  const l = layoutWall(wall, A);
  it('course count follows brick height + joint: 2743.2 / 65 → 43 courses', () => {
    const plain = layoutWall({ ...wall, openings: [] }, A);
    const ys = new Set(plain.bricks.map((b) => b.y));
    expect(ys.size).toBe(Math.ceil(ftInToMm(9, 0) / 65));
  });
  it('alternate courses are offset half a brick (stretcher bond)', () => {
    const c0 = l.bricks.filter((b) => b.y === 0).map((b) => b.x);
    const c1 = l.bricks.filter((b) => b.y === 65).map((b) => b.x);
    expect(c0[0]).toBe(0);
    expect(c1[0]).toBe(0);
    expect(c1[1]).toBeCloseTo(120); // half-brick closer at the end, then full bricks
    expect(c0[1]).toBeCloseTo(240);
  });
  it('the door is a real hole: no brick overlaps it', () => {
    const o = l.openings[0];
    for (const b of l.bricks) {
      const overlap = Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x) > 0.01 && Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y) > 0.01;
      expect(overlap).toBe(false);
    }
  });
  it('mortar + openings exactly cover the face', () => {
    expect(area(l.mortar) + area(l.openings)).toBeCloseTo(wall.L * wall.H, 0);
  });
  it('drawn bricks agree with the estimate (volume method) within 3 %', () => {
    // 9" = two wythes of stretchers; each drawn face of 230 × 55 is one brick per wythe.
    const drawn = (area(l.bricks) / (230 * 55)) * 2;
    const est = estimateWall(wall, A).bricks;
    expect(Math.abs(drawn - est) / est).toBeLessThan(0.03);
  });
  it('openings spaced evenly; flag when they do not fit', () => {
    const p = placeOpenings(3000, 3000, [{ ...door, w: 1000, count: 2 }]);
    expect(p.rects.map((r) => Math.round(r.x))).toEqual([333, 1667]);
    expect(placeOpenings(1000, 3000, [{ ...door, w: 800, count: 2 }]).fits).toBe(false);
  });
  it('rect subtraction', () => {
    expect(area(subtract({ x: 0, y: 0, w: 10, h: 10 }, { x: 2, y: 2, w: 3, h: 3 }))).toBe(91);
    expect(subtract({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 3, h: 3 })).toHaveLength(1);
  });
});

describe('WebGL-absent path renders the SVG elevation', () => {
  it('chooses svg without WebGL', () => {
    expect(previewMode(false)).toBe('svg');
    expect(previewMode(true)).toBe('3d');
  });
  it('svg has one rect per brick, the opening, and the dimension labels', () => {
    const l = layoutWall(wall, A);
    const svg = elevationSvg(l, { length: "10'-0\"", height: "9'-0\"", title: 'wall' });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.match(/class="b"/g)!.length).toBe(l.bricks.length);
    expect(svg.match(/class="o"/g)!.length).toBe(1);
    expect(svg).toContain('10\'-0&quot;');
  });
});
