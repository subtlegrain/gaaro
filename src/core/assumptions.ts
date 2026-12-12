// Every constant the estimate depends on. All are editable in the मान्यता screen,
// and each carries the label of where it comes from. Nothing here is a code or
// standard citation unless it says so: these are common site practice.
export interface Assumptions {
  brickL: number; // mm
  brickW: number; // mm
  brickH: number; // mm
  joint: number; // mm
  cementBulkDensity: number; // kg/m³
  bagKg: number; // kg per bag
  mortarDryFactor: number; // wet → dry volume of mortar
  concreteDryFactor: number; // wet → dry volume of concrete
  brickWastePct: number;
  materialWastePct: number; // cement, sand, aggregate
  wallMortarSand: number; // 1 : x for brickwork
  plasterMortarSand: number; // 1 : x for plaster
  tipperCft: number; // what one tipper load holds, cft
}

export type SourceKey = 'srcCommon' | 'srcDerived' | 'srcLocal';

export interface AssumptionMeta {
  key: keyof Assumptions;
  unit: 'mm' | 'kgm3' | 'kg' | 'x' | 'pct' | 'ratio' | 'cft';
  source: SourceKey;
  min: number;
  max: number;
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  brickL: 230,
  brickW: 110,
  brickH: 55,
  joint: 10,
  cementBulkDensity: 1440,
  bagKg: 50,
  mortarDryFactor: 1.33,
  concreteDryFactor: 1.54,
  brickWastePct: 5,
  materialWastePct: 5,
  wallMortarSand: 6,
  plasterMortarSand: 4,
  tipperCft: 100
};

export const ASSUMPTION_META: AssumptionMeta[] = [
  { key: 'brickL', unit: 'mm', source: 'srcCommon', min: 150, max: 400 },
  { key: 'brickW', unit: 'mm', source: 'srcCommon', min: 60, max: 250 },
  { key: 'brickH', unit: 'mm', source: 'srcCommon', min: 40, max: 150 },
  { key: 'joint', unit: 'mm', source: 'srcCommon', min: 3, max: 25 },
  { key: 'cementBulkDensity', unit: 'kgm3', source: 'srcCommon', min: 1000, max: 1800 },
  { key: 'bagKg', unit: 'kg', source: 'srcCommon', min: 10, max: 100 },
  { key: 'mortarDryFactor', unit: 'x', source: 'srcCommon', min: 1, max: 2 },
  { key: 'concreteDryFactor', unit: 'x', source: 'srcCommon', min: 1, max: 2 },
  { key: 'brickWastePct', unit: 'pct', source: 'srcCommon', min: 0, max: 30 },
  { key: 'materialWastePct', unit: 'pct', source: 'srcCommon', min: 0, max: 30 },
  { key: 'wallMortarSand', unit: 'ratio', source: 'srcCommon', min: 1, max: 12 },
  { key: 'plasterMortarSand', unit: 'ratio', source: 'srcCommon', min: 1, max: 12 },
  { key: 'tipperCft', unit: 'cft', source: 'srcLocal', min: 10, max: 1000 }
];

/** Volume of one cement bag: mass ÷ loose bulk density. 50 ÷ 1440 = 0.034722 m³. */
export function bagVolumeM3(a: Assumptions): number {
  return a.bagKg / a.cementBulkDensity;
}

export function sanitizeAssumptions(raw: Partial<Assumptions> | undefined): Assumptions {
  const out = { ...DEFAULT_ASSUMPTIONS };
  if (!raw) return out;
  for (const m of ASSUMPTION_META) {
    const v = Number((raw as Record<string, unknown>)[m.key]);
    if (Number.isFinite(v) && v >= m.min && v <= m.max) out[m.key] = v;
  }
  return out;
}
