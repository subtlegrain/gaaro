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
  it('9" wall: English bond — header course with a queen closer over every stretcher course', () => {
    const c0 = l.bricks.filter((b) => b.y === 0);
    const c1 = l.bricks.filter((b) => b.y === 65);
    expect(c0.every((b) => !b.header)).toBe(true);
    expect(c0.slice(0, 2).map((b) => b.x)).toEqual([0, 240]);
    expect(c1.every((b) => b.header)).toBe(true);
    // header 0–110, queen closer 120–170, headers from 180 at 120 pitch
    expect(c1.slice(0, 4).map((b) => [b.x, b.w])).toEqual([[0, 110], [120, 50], [180, 110], [300, 110]]);
    // no vertical joint of the header course lines up with a stretcher joint (230–240)
    expect(c1.some((b) => b.x < 230 && b.x + b.w > 240)).toBe(true);
  });
  it('4" wall: stretcher bond, alternate courses offset half a brick', () => {
    const h = layoutWall({ ...wall, thick: 'half', openings: [] }, A);
    const c1 = h.bricks.filter((b) => b.y === 65).map((b) => b.x);
    expect(c1[0]).toBe(0);
    expect(c1[1]).toBeCloseTo(120);
    expect(h.bricks.some((b) => b.header)).toBe(false);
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
    // 9" English bond: a stretcher face (230 × 55) stands for 2 bricks (two wythes deep);
    // a header face (110 × 55) is one brick laid right through the wall.
    const str = area(l.bricks.filter((b) => !b.header)), hdr = area(l.bricks.filter((b) => b.header));
    const drawn = (str / (230 * 55)) * 2 + hdr / (110 * 55);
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

describe('course numbering for the 3D count', () => {
  it('every brick knows its course; 9 ft ÷ 65 mm → 43 courses', () => {
    const l = layoutWall(wall, A);
    expect(l.courses).toBe(43);
    expect(l.bricks.every((b) => typeof b.c === 'number' && b.c >= 0 && b.c < 43)).toBe(true);
    // bricks cut above the door still belong to their course
    const above = l.bricks.filter((b) => b.y > 2133 && b.y < 2134);
    expect(above.length).toBeGreaterThan(0);
    expect(above.every((b) => b.c === 32)).toBe(true);
  });
});
