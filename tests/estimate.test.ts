import { describe, it, expect } from 'vitest';
import { DEFAULT_ASSUMPTIONS as A, bagVolumeM3, sanitizeAssumptions } from '../src/core/assumptions';
import { estimateWall, estimatePlaster, estimateSlab, toOrder, costOrder, costJob, wallThicknessMm } from '../src/core/estimate';
import { ftInToMm } from '../src/core/units';
import type { WallItem, PlasterItem, SlabItem, Job } from '../src/core/types';
import { EMPTY_PRICES } from '../src/core/types';

const door = (count = 1) => ({ id: 'd', preset: 'door', w: ftInToMm(3, 0), h: ftInToMm(7, 0), sill: 0, count });

describe('wall: 10 ft × 9 ft, 9" wall, one 3 × 7 ft door (worked by hand)', () => {
  /*
   * Brick 230 × 110 × 55 mm, joint 10 mm.
   * 1. Face:   10 ft = 3.048 m, 9 ft = 2.7432 m → 3.048 × 2.7432 = 8.36127 m²
   * 2. Door:   3 ft = 0.9144 m, 7 ft = 2.1336 m → 0.9144 × 2.1336 = 1.95096 m²
   * 3. Net:    8.36127 − 1.95096 = 6.41031 m²
   * 4. 9" wall is one brick length thick: 0.230 m; with one joint the nominal depth is 0.240 m.
   *    Nominal volume = 6.41031 × 0.240 = 1.53847 m³
   * 5. One brick + its mortar: 0.240 × 0.120 × 0.065 = 0.001872 m³ → 534.19 bricks per m³
   * 6. Bricks = 1.53847 ÷ 0.001872 = 821.83 → 822 (±1)
   * 7. Bare brick volume 0.23 × 0.11 × 0.055 = 0.0013915 m³; 821.83 × 0.0013915 = 1.14358 m³
   *    Wet mortar = 1.53847 − 1.14358 = 0.39489 m³; dry = × 1.33 = 0.52521 m³
   * 8. Mortar 1:6 → cement = 0.52521 ÷ 7 = 0.075029 m³; one bag = 50 ÷ 1440 = 0.034722 m³
   *    → 2.161 bags; sand = 0.52521 × 6 ÷ 7 = 0.45018 m³ = 15.90 cft
   * 9. Order with 5 % wastage: 821.83 × 1.05 = 862.9 → 863 bricks; 2.161 × 1.05 = 2.27 → 3 bags.
   */
  const wall: WallItem = { id: 'w', kind: 'wall', L: ftInToMm(10, 0), H: ftInToMm(9, 0), thick: 'one', mortarSand: 6, openings: [door()] };
  const r = estimateWall(wall, A);
  it('areas', () => {
    expect(r.faceM2).toBeCloseTo(8.36127, 4);
    expect(r.openM2).toBeCloseTo(1.95096, 4);
    expect(r.netM2).toBeCloseTo(6.41031, 4);
  });
  it('bricks to ±1', () => {
    expect(Math.abs(r.bricks - 822)).toBeLessThanOrEqual(1);
  });
  it('mortar, cement, sand', () => {
    expect(r.mortarWetM3).toBeCloseTo(0.39489, 4);
    expect(r.mortarDryM3).toBeCloseTo(0.52521, 4);
    expect(r.cementBags).toBeCloseTo(2.161, 2);
    expect(r.sandM3).toBeCloseTo(0.45018, 4);
  });
  it('order rounds up after wastage', () => {
    const o = toOrder(r, A);
    expect(o.bricks).toBe(863);
    expect(o.cementBags).toBe(3);
    expect(o.sandCft).toBeCloseTo(15.898 * 1.05, 1);
  });
});

describe('wall: 4" and 14" thickness come from brick geometry', () => {
  it('thicknesses', () => {
    expect(wallThicknessMm('half', A)).toBe(110);
    expect(wallThicknessMm('one', A)).toBe(230);
    expect(wallThicknessMm('oneHalf', A)).toBe(350);
  });
  /*
   * 1 m × 1 m, 4" (half brick): nominal depth 0.110 + 0.010 = 0.120 m → 0.12 m³
   * 0.12 ÷ 0.001872 = 64.10 bricks (one stretcher face is 0.24 × 0.065 = 0.0156 m² → 1/0.0156 = 64.10) ✓
   */
  it('1 m² of 4" wall ≈ 64 bricks', () => {
    const r = estimateWall({ id: 'x', kind: 'wall', L: 1000, H: 1000, thick: 'half', mortarSand: 4, openings: [] }, A);
    expect(Math.abs(r.bricks - 64)).toBeLessThanOrEqual(1);
  });
  /* 1 m², 14": depth 0.350 + 0.010 = 0.36 m³ ÷ 0.001872 = 192.31 */
  it('1 m² of 14" wall ≈ 192 bricks', () => {
    const r = estimateWall({ id: 'x', kind: 'wall', L: 1000, H: 1000, thick: 'oneHalf', mortarSand: 6, openings: [] }, A);
    expect(Math.abs(r.bricks - 192)).toBeLessThanOrEqual(1);
  });
  it('changing brick size changes the count (nothing hardcoded)', () => {
    const big = { ...A, brickL: 240, brickW: 115, brickH: 57 };
    const w: WallItem = { id: 'x', kind: 'wall', L: 1000, H: 1000, thick: 'half', mortarSand: 4, openings: [] };
    // (0.115 + 0.01) / (0.25 × 0.125 × 0.067) = 59.70
    expect(estimateWall(w, big).bricks).toBeCloseTo(59.70, 1);
  });
  it('openings bigger than the wall are flagged and never go negative', () => {
    const r = estimateWall({ id: 'x', kind: 'wall', L: 1000, H: 1000, thick: 'half', mortarSand: 4, openings: [door(2)] }, A);
    expect(r.overOpen).toBe(true);
    expect(r.bricks).toBe(0);
  });
});

describe('plaster', () => {
  /*
   * 10 ft × 9 ft wall, one 3 × 7 door, both sides, 12 mm, 1:4
   * net 6.41031 m² × 2 = 12.82062 m²; wet = × 0.012 = 0.153847 m³; dry × 1.33 = 0.204617 m³
   * cement = 0.204617 ÷ 5 = 0.040923 m³ ÷ 0.034722 = 1.1786 bags; sand = 0.204617 × 4/5 = 0.163694 m³
   */
  const p: PlasterItem = { id: 'p', kind: 'plaster', L: ftInToMm(10, 0), H: ftInToMm(9, 0), sides: 2, t: 12, mortarSand: 4, openings: [door()] };
  it('both sides', () => {
    const r = estimatePlaster(p, A);
    expect(r.areaM2).toBeCloseTo(12.82062, 4);
    expect(r.dryM3).toBeCloseTo(0.204617, 5);
    expect(r.cementBags).toBeCloseTo(1.1786, 3);
    expect(r.sandM3).toBeCloseTo(0.163694, 5);
  });
  it('one side is half', () => {
    expect(estimatePlaster({ ...p, sides: 1 }, A).cementBags).toBeCloseTo(1.1786 / 2, 3);
  });
});

describe('slab / PCC', () => {
  /*
   * 10 ft × 12 ft × 4", 1:2:4
   * 3.048 × 3.6576 × 0.1016 = 1.132674 m³ wet; × 1.54 = 1.744318 m³ dry; parts 7
   * cement 1.744318/7 = 0.249188 m³ ÷ 0.034722 = 7.1766 bags
   * sand 2/7 = 0.498377 m³; aggregate 4/7 = 0.996753 m³
   */
  const s: SlabItem = { id: 's', kind: 'slab', L: ftInToMm(10, 0), W: ftInToMm(12, 0), t: ftInToMm(0, 4), mix: [1, 2, 4] };
  it('1:2:4', () => {
    const r = estimateSlab(s, A);
    expect(r.wetM3).toBeCloseTo(1.132674, 5);
    expect(r.cementBags).toBeCloseTo(7.1766, 3);
    expect(r.sandM3).toBeCloseTo(0.498377, 5);
    expect(r.aggM3).toBeCloseTo(0.996753, 5);
  });
  it('1:1.5:3 uses more cement than 1:2:4', () => {
    expect(estimateSlab({ ...s, mix: [1, 1.5, 3] }, A).cementBags).toBeGreaterThan(estimateSlab(s, A).cementBags);
    // 1.744318 / 5.5 / 0.034722 = 9.1339
    expect(estimateSlab({ ...s, mix: [1, 1.5, 3] }, A).cementBags).toBeCloseTo(9.1339, 3);
  });
  it('broken custom mix gives zero instead of NaN', () => {
    expect(estimateSlab({ ...s, mix: [0, 0, 0] }, A).cementBags).toBe(0);
  });
});

describe('assumptions', () => {
  it('bag volume derives from bulk density: 50 / 1440 = 0.0347 m³', () => {
    expect(bagVolumeM3(A)).toBeCloseTo(0.0347, 4);
  });
  it('sanitize rejects out-of-range values', () => {
    const s = sanitizeAssumptions({ joint: 999, brickL: 240 } as any);
    expect(s.joint).toBe(10);
    expect(s.brickL).toBe(240);
  });
});

describe('costing in paisa', () => {
  it('job total from rates', () => {
    const job: Job = {
      id: 'j', name: 'x', owner: '', createdAt: 0, labourDays: 2,
      items: [{ id: 'w', kind: 'wall', L: ftInToMm(10, 0), H: ftInToMm(9, 0), thick: 'one', mortarSand: 6, openings: [door()] }]
    };
    const prices = { ...EMPTY_PRICES, brick: 1800, cement: 85000, sand: 0, labourDay: 250000 };
    const { order, costing } = costJob(job, prices, A);
    // 863 × रु 18 = 15,534; 3 × 850 = 2,550; 2 × 2,500 = 5,000 → रु 23,084
    expect(order.bricks).toBe(863);
    expect(costing.total).toBe(2308400);
    expect(costing.missingRates).toEqual(['sand']);
  });
  it('sand per m³ vs per tipper', () => {
    const o = toOrder({ bricks: 0, cementBags: 0, sandM3: 1, aggM3: 0 }, { ...A, materialWastePct: 0 });
    const perM3 = costOrder(o, { ...EMPTY_PRICES, sand: 100000, sandUnit: 'm3' }, 0, A);
    expect(perM3.total).toBe(100000);
    const perTip = costOrder(o, { ...EMPTY_PRICES, sand: 100000, sandUnit: 'tipper' }, 0, A);
    // 1 m³ = 35.3147 cft = 0.353147 of a 100-cft tipper
    expect(perTip.total).toBe(35315);
  });
});
