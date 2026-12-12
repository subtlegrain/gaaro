export type Kind = 'wall' | 'plaster' | 'slab';
export type WallThick = 'half' | 'one' | 'oneHalf'; // ४", ९", १४"

export interface Opening {
  id: string;
  preset: string; // key into OPENING_PRESETS, or 'custom'
  w: number; // mm
  h: number; // mm
  sill: number; // mm from floor (for drawing only)
  count: number;
}

export interface WallItem {
  id: string;
  kind: 'wall';
  L: number; // mm
  H: number; // mm
  thick: WallThick;
  mortarSand: number; // 1 : x
  openings: Opening[];
}

export interface PlasterItem {
  id: string;
  kind: 'plaster';
  L: number;
  H: number;
  sides: 1 | 2;
  t: number; // mm
  mortarSand: number;
  openings: Opening[];
}

export interface SlabItem {
  id: string;
  kind: 'slab';
  L: number;
  W: number;
  t: number; // mm
  mix: [number, number, number]; // cement : sand : aggregate
}

export type Item = WallItem | PlasterItem | SlabItem;

export type BulkUnit = 'tipper' | 'cft';

/** Every price is integer paisa; 0 means "not entered yet". */
export interface Prices {
  brick: number; // per piece
  cement: number; // per bag
  sand: number; // per sandUnit
  sandUnit: BulkUnit;
  aggregate: number; // per aggUnit
  aggUnit: BulkUnit;
  labourDay: number; // per day
}

export interface Job {
  id: string;
  name: string;
  owner: string;
  createdAt: number; // epoch ms
  items: Item[];
  labourDays: number;
  labourMode?: 'days' | 'sqft' | 'thousand'; // ठेक्का: per sq ft or per 1000 bricks
  contractRate?: number; // paisa per sq ft or per 1000 bricks
}

export const EMPTY_PRICES: Prices = {
  brick: 0,
  cement: 0,
  sand: 0,
  sandUnit: 'tipper',
  aggregate: 0,
  aggUnit: 'tipper',
  labourDay: 0
};
