// Quantity take-off. Everything is computed from geometry and the editable Assumptions;
// no per-wall brick numbers are hardcoded anywhere.
import { Assumptions, bagVolumeM3 } from './assumptions';
import type { Item, Opening, PlasterItem, Prices, SlabItem, WallItem, WallThick, Job } from './types';
import { m3ToCft, cftToM3 } from './units';

export const THICK_INCH: Record<WallThick, number> = { half: 4, one: 9, oneHalf: 14 };

/** Actual (built) thickness in mm from brick size: ½ brick = W, 1 brick = L, 1½ brick = L + joint + W. */
export function wallThicknessMm(thick: WallThick, a: Assumptions): number {
  if (thick === 'half') return a.brickW;
  if (thick === 'one') return a.brickL;
  return a.brickL + a.joint + a.brickW;
}

/** Number of brick widths across the wall, used for drawing. */
export function wythes(thick: WallThick): number {
  return thick === 'half' ? 1 : thick === 'one' ? 2 : 3;
}

export function openingsAreaM2(openings: Opening[]): number {
  return openings.reduce((s, o) => s + (o.w / 1000) * (o.h / 1000) * Math.max(0, o.count), 0);
}

export interface Materials {
  bricks: number; // exact, before wastage
  cementBags: number; // exact, before wastage
  sandM3: number;
  aggM3: number;
}

export const ZERO: Materials = { bricks: 0, cementBags: 0, sandM3: 0, aggM3: 0 };

export function addMaterials(a: Materials, b: Materials): Materials {
  return {
    bricks: a.bricks + b.bricks,
    cementBags: a.cementBags + b.cementBags,
    sandM3: a.sandM3 + b.sandM3,
    aggM3: a.aggM3 + b.aggM3
  };
}

export interface WallResult extends Materials {
  faceM2: number;
  openM2: number;
  netM2: number;
  thicknessMm: number;
  nominalM3: number; // net face × (thickness + joint)
  bricksPerM3: number;
  mortarWetM3: number;
  mortarDryM3: number;
  overOpen: boolean; // openings larger than the wall
}

/**
 * Brickwork by the unit-volume method:
 *   one brick with its share of mortar occupies (L+j)(W+j)(H+j);
 *   the wall's nominal volume is net face area × (built thickness + j).
 *   bricks = nominal volume ÷ unit volume
 *   wet mortar = nominal volume − bricks × bare brick volume
 *   dry mortar = wet × dry factor, split 1 : x into cement and sand.
 */
export function estimateWall(w: WallItem, a: Assumptions): WallResult {
  const L = w.L / 1000, H = w.H / 1000;
  const j = a.joint / 1000;
  const bl = a.brickL / 1000, bw = a.brickW / 1000, bh = a.brickH / 1000;
  const T = wallThicknessMm(w.thick, a) / 1000;
  const faceM2 = Math.max(0, L * H);
  const openM2 = openingsAreaM2(w.openings);
  const overOpen = openM2 > faceM2 + 1e-9;
  const netM2 = Math.max(0, faceM2 - openM2);
  const nominalM3 = netM2 * (T + j);
  const unit = (bl + j) * (bw + j) * (bh + j);
  const bricksPerM3 = 1 / unit;
  const bricks = nominalM3 / unit;
  const mortarWetM3 = Math.max(0, nominalM3 - bricks * bl * bw * bh);
  const mortarDryM3 = mortarWetM3 * a.mortarDryFactor;
  const r = w.mortarSand;
  const cementM3 = mortarDryM3 / (1 + r);
  return {
    faceM2, openM2, netM2, thicknessMm: T * 1000, nominalM3, bricksPerM3,
    bricks, mortarWetM3, mortarDryM3,
    cementBags: cementM3 / bagVolumeM3(a),
    sandM3: (mortarDryM3 * r) / (1 + r),
    aggM3: 0,
    overOpen
  };
}

export interface PlasterResult extends Materials {
  areaM2: number; // both sides counted
  wetM3: number;
  dryM3: number;
  overOpen: boolean;
}

/** Plaster: (face − openings) × sides × thickness = wet; × dry factor; split 1 : x. */
export function estimatePlaster(p: PlasterItem, a: Assumptions): PlasterResult {
  const face = (p.L / 1000) * (p.H / 1000);
  const open = openingsAreaM2(p.openings);
  const areaM2 = Math.max(0, face - open) * p.sides;
  const wetM3 = areaM2 * (p.t / 1000);
  const dryM3 = wetM3 * a.mortarDryFactor;
  const r = p.mortarSand;
  return {
    areaM2, wetM3, dryM3,
    bricks: 0,
    cementBags: dryM3 / (1 + r) / bagVolumeM3(a),
    sandM3: (dryM3 * r) / (1 + r),
    aggM3: 0,
    overOpen: open > face + 1e-9
  };
}

export interface SlabResult extends Materials {
  wetM3: number;
  dryM3: number;
}

/** Concrete: L × W × t = wet; × dry factor; split c : s : a. */
export function estimateSlab(s: SlabItem, a: Assumptions): SlabResult {
  const wetM3 = (s.L / 1000) * (s.W / 1000) * (s.t / 1000);
  const dryM3 = wetM3 * a.concreteDryFactor;
  const [c, sa, ag] = s.mix;
  const sum = c + sa + ag;
  if (!(sum > 0) || c <= 0) return { wetM3, dryM3, bricks: 0, cementBags: 0, sandM3: 0, aggM3: 0 };
  return {
    wetM3, dryM3,
    bricks: 0,
    cementBags: (dryM3 * c) / sum / bagVolumeM3(a),
    sandM3: (dryM3 * sa) / sum,
    aggM3: (dryM3 * ag) / sum
  };
}

export function estimateItem(it: Item, a: Assumptions): Materials {
  if (it.kind === 'wall') return estimateWall(it, a);
  if (it.kind === 'plaster') return estimatePlaster(it, a);
  return estimateSlab(it, a);
}

/** What to actually order: wastage added, bricks and bags rounded up to whole pieces. */
export interface Order {
  bricks: number;
  cementBags: number;
  sandM3: number;
  sandCft: number;
  sandTipper: number;
  aggM3: number;
  aggCft: number;
  aggTipper: number;
}

export function toOrder(m: Materials, a: Assumptions): Order {
  const mw = 1 + a.materialWastePct / 100;
  const sandM3 = m.sandM3 * mw;
  const aggM3 = m.aggM3 * mw;
  const tipM3 = cftToM3(a.tipperCft);
  return {
    bricks: Math.ceil(m.bricks * (1 + a.brickWastePct / 100) - 1e-9),
    cementBags: Math.ceil(m.cementBags * mw - 1e-9),
    sandM3,
    sandCft: m3ToCft(sandM3),
    sandTipper: sandM3 / tipM3,
    aggM3,
    aggCft: m3ToCft(aggM3),
    aggTipper: aggM3 / tipM3
  };
}

export interface CostLine {
  key: 'bricks' | 'cement' | 'sand' | 'aggregate' | 'labour';
  qty: number;
  unit: 'piece' | 'bag' | 'tipper' | 'm3' | 'day';
  rate: number; // paisa per unit
  amount: number; // paisa
}

export interface Costing {
  lines: CostLine[];
  total: number; // paisa
  missingRates: CostLine['key'][];
}

/** Costs from the order quantities. Every amount is rounded to whole paisa. */
export function costOrder(o: Order, prices: Prices, labourDays: number, a: Assumptions): Costing {
  const lines: CostLine[] = [];
  const missing: CostLine['key'][] = [];
  const push = (l: CostLine) => {
    if (l.qty <= 0) return;
    if (l.rate <= 0) missing.push(l.key);
    lines.push(l);
  };
  push({ key: 'bricks', qty: o.bricks, unit: 'piece', rate: prices.brick, amount: Math.round(o.bricks * prices.brick) });
  push({ key: 'cement', qty: o.cementBags, unit: 'bag', rate: prices.cement, amount: Math.round(o.cementBags * prices.cement) });
  const sandQty = prices.sandUnit === 'tipper' ? o.sandTipper : o.sandM3;
  push({ key: 'sand', qty: sandQty, unit: prices.sandUnit, rate: prices.sand, amount: Math.round(sandQty * prices.sand) });
  const aggQty = prices.aggUnit === 'tipper' ? o.aggTipper : o.aggM3;
  push({ key: 'aggregate', qty: aggQty, unit: prices.aggUnit, rate: prices.aggregate, amount: Math.round(aggQty * prices.aggregate) });
  push({ key: 'labour', qty: labourDays, unit: 'day', rate: prices.labourDay, amount: Math.round(labourDays * prices.labourDay) });
  void a;
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0), missingRates: missing };
}

/** Job total: sum exact materials of every item, then add wastage and round once. */
export function jobMaterials(job: Job, a: Assumptions): Materials {
  return job.items.reduce((s, it) => addMaterials(s, estimateItem(it, a)), ZERO);
}

export function costJob(job: Job, prices: Prices, a: Assumptions): { order: Order; costing: Costing } {
  const order = toOrder(jobMaterials(job, a), a);
  return { order, costing: costOrder(order, prices, job.labourDays, a) };
}
