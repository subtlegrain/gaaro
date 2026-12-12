import { describe, it, expect } from 'vitest';
import { DEFAULT_ASSUMPTIONS as A } from '../src/core/assumptions';
import { costJob, labourBasis, jobLabour } from '../src/core/estimate';
import { ftInToMm } from '../src/core/units';
import { EMPTY_PRICES, type Job } from '../src/core/types';

const door = { id: 'd', preset: 'door', w: ftInToMm(3, 0), h: ftInToMm(7, 0), sill: 0, count: 1 };
const wall = { id: 'w', kind: 'wall' as const, L: ftInToMm(10, 0), H: ftInToMm(9, 0), thick: 'one' as const, mortarSand: 6, openings: [door] };
const plaster = { id: 'p', kind: 'plaster' as const, L: ftInToMm(10, 0), H: ftInToMm(9, 0), sides: 2 as const, t: 12, mortarSand: 4, openings: [door] };
const slab = { id: 's', kind: 'slab' as const, L: ftInToMm(10, 0), W: ftInToMm(12, 0), t: ftInToMm(0, 3), mix: [1, 3, 6] as [number, number, number] };
const job = (items: Job['items'], mode: Job['labourMode'], rate: number): Job =>
  ({ id: 'j', name: 'x', owner: '', createdAt: 0, labourDays: 4, labourMode: mode, contractRate: rate, items });

describe('ठेक्का (contract labour)', () => {
  /*
   * Wall 10 × 9 ft less a 3 × 7 door = 90 − 21 = 69 sq ft (one face)
   * Plaster, both sides of the same wall = 2 × 69 = 138 sq ft
   * Floor PCC 10 × 12 ft = 120 sq ft
   * All three: 69 + 138 + 120 = 327 sq ft × रु 25 = रु 8,175
   */
  it('per sq ft: wall one face + plaster each side + slab plan area', () => {
    expect(labourBasis(job([wall], 'sqft', 0), A).sqft).toBeCloseTo(69, 6);
    expect(labourBasis(job([wall, plaster, slab], 'sqft', 0), A).sqft).toBeCloseTo(327, 6);
    const { costing } = costJob(job([wall, plaster, slab], 'sqft', 2500), EMPTY_PRICES, A);
    expect(costing.labourTotal).toBe(817500);
  });
  /*
   * Bricks laid (no wastage) = 821.83 → 822 = 0.822 thousand × रु 3,000 = रु 2,466
   */
  it('per 1000 bricks counts bricks laid, not bricks ordered', () => {
    const l = jobLabour(job([wall, plaster], 'thousand', 300000), EMPTY_PRICES, A);
    expect(l).toEqual({ qty: 0.822, unit: 'thousand', rate: 300000 });
    expect(costJob(job([wall], 'thousand', 300000), EMPTY_PRICES, A).costing.labourTotal).toBe(246600);
  });
  it('days mode uses the daily rate and keeps material and labour totals apart', () => {
    const { costing } = costJob(job([wall], 'days', 0), { ...EMPTY_PRICES, brick: 1800, labourDay: 250000 }, A);
    expect(costing.labourTotal).toBe(1000000);
    expect(costing.materialTotal).toBe(863 * 1800);
    expect(costing.total).toBe(costing.materialTotal + costing.labourTotal);
  });
  it('no contract rate yet → labour line flagged as missing, total unaffected', () => {
    const { costing } = costJob(job([wall], 'sqft', 0), EMPTY_PRICES, A);
    expect(costing.missingRates).toContain('labour');
    expect(costing.labourTotal).toBe(0);
  });
});
