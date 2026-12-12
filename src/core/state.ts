// Pure state transitions. The UI calls these; tests call these.
import { Assumptions, DEFAULT_ASSUMPTIONS, sanitizeAssumptions } from './assumptions';
import type { Lang } from './format';
import { EMPTY_PRICES, Item, Job, Kind, PlasterItem, Prices, SlabItem, WallItem } from './types';
import { ftInToMm, CFT_PER_M3 } from './units';

export type UnitMode = 'ftin' | 'm';

export interface Settings {
  lang: Lang;
  big: boolean;
  unit: UnitMode;
  mistriName: string;
  mistriPhone: string;
}

export interface Drafts {
  wall: WallItem;
  plaster: PlasterItem;
  slab: SlabItem;
}

export interface AppState {
  v: 1;
  jobs: Job[];
  currentJobId: string | null;
  prices: Prices;
  assumptions: Assumptions;
  settings: Settings;
  drafts: Drafts;
  kind: Kind;
  editingId: string | null;
}

let counter = 0;
export function uid(): string {
  counter = (counter + 1) % 1e6;
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter.toString(36);
}

export function blankDrafts(a: Assumptions = DEFAULT_ASSUMPTIONS): Drafts {
  return {
    wall: { id: '', kind: 'wall', L: 0, H: 0, thick: 'one', mortarSand: a.wallMortarSand, openings: [] },
    plaster: { id: '', kind: 'plaster', L: 0, H: 0, sides: 2, t: 12, mortarSand: a.plasterMortarSand, openings: [] },
    slab: { id: '', kind: 'slab', L: 0, W: 0, t: ftInToMm(0, 4), mix: [1, 2, 4] }
  };
}

export function defaultState(): AppState {
  return {
    v: 1,
    jobs: [],
    currentJobId: null,
    prices: { ...EMPTY_PRICES },
    assumptions: { ...DEFAULT_ASSUMPTIONS },
    settings: { lang: 'ne', big: false, unit: 'ftin', mistriName: '', mistriPhone: '' },
    drafts: blankDrafts(),
    kind: 'wall',
    editingId: null
  };
}

export function isDraftEmpty(it: Item): boolean {
  if (it.kind === 'slab') return !(it.L > 0 && it.W > 0 && it.t > 0);
  return !(it.L > 0 && it.H > 0);
}

export function currentJob(s: AppState): Job | null {
  return s.jobs.find((j) => j.id === s.currentJobId) ?? null;
}

export function newJob(s: AppState, name: string, owner = ''): AppState {
  const job: Job = { id: uid(), name: name.trim(), owner: owner.trim(), createdAt: Date.now(), items: [], labourDays: 0, labourMode: 'days', contractRate: 0 };
  return { ...s, jobs: [job, ...s.jobs], currentJobId: job.id, editingId: null };
}

export function updateJob(s: AppState, id: string, patch: Partial<Pick<Job, 'name' | 'owner' | 'labourDays' | 'labourMode' | 'contractRate'>>): AppState {
  return { ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) };
}

export function deleteJob(s: AppState, id: string): AppState {
  const jobs = s.jobs.filter((j) => j.id !== id);
  return { ...s, jobs, currentJobId: s.currentJobId === id ? jobs[0]?.id ?? null : s.currentJobId, editingId: null };
}

/**
 * Saves the draft of the current kind into the current job (creating a job if there is none).
 * If an item is being edited it is replaced in place. The draft is then cleared for the next wall.
 */
export function saveDraft(s: AppState, defaultJobName: string): AppState {
  let st = s;
  if (!currentJob(st)) st = newJob(st, defaultJobName);
  const draft = st.drafts[st.kind];
  if (isDraftEmpty(draft)) return st;
  const job = currentJob(st)!;
  const editing = st.editingId && job.items.some((i) => i.id === st.editingId);
  const item = { ...draft, id: editing ? st.editingId! : uid() } as Item;
  const items = editing ? job.items.map((i) => (i.id === item.id ? item : i)) : [...job.items, item];
  const fresh = blankDrafts(st.assumptions)[st.kind];
  // keep the chosen thickness / ratio so the next wall of the same kind is one tap less
  const keep = { ...fresh, ...pickSticky(draft) } as Item;
  return {
    ...st,
    jobs: st.jobs.map((j) => (j.id === job.id ? { ...j, items } : j)),
    drafts: { ...st.drafts, [st.kind]: keep },
    editingId: null
  };
}

function pickSticky(it: Item): Partial<Item> {
  if (it.kind === 'wall') return { thick: it.thick, mortarSand: it.mortarSand, H: it.H };
  if (it.kind === 'plaster') return { sides: it.sides, t: it.t, mortarSand: it.mortarSand, H: it.H };
  return { t: it.t, mix: it.mix };
}

export function editItem(s: AppState, itemId: string): AppState {
  const job = currentJob(s);
  const it = job?.items.find((i) => i.id === itemId);
  if (!it) return s;
  return { ...s, kind: it.kind, drafts: { ...s.drafts, [it.kind]: structuredClone(it) }, editingId: it.id };
}

export function cancelEdit(s: AppState): AppState {
  return { ...s, editingId: null, drafts: { ...s.drafts, [s.kind]: blankDrafts(s.assumptions)[s.kind] } };
}

export function removeItem(s: AppState, itemId: string): AppState {
  const job = currentJob(s);
  if (!job) return s;
  return {
    ...s,
    jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, items: j.items.filter((i) => i.id !== itemId) } : j)),
    editingId: s.editingId === itemId ? null : s.editingId
  };
}

/** Makes a plaster draft from a saved wall: same face, same openings. */
export function plasterFromWall(s: AppState, wallId: string): AppState {
  const it = currentJob(s)?.items.find((i) => i.id === wallId);
  if (!it || it.kind !== 'wall') return s;
  const p: PlasterItem = {
    ...s.drafts.plaster, id: '', L: it.L, H: it.H,
    openings: it.openings.map((o) => ({ ...o, id: uid() }))
  };
  return { ...s, kind: 'plaster', drafts: { ...s.drafts, plaster: p }, editingId: null };
}

/** Accepts anything (from storage or a backup) and returns a valid state. */
export function hydrate(raw: unknown): AppState {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<AppState>;
  const jobs = Array.isArray(r.jobs) ? r.jobs.filter((j) => j && typeof j.id === 'string' && Array.isArray(j.items)) : [];
  return {
    ...d,
    jobs: jobs.map((j) => ({
      ...j, labourDays: Number(j.labourDays) || 0, owner: j.owner ?? '', name: j.name ?? '',
      labourMode: j.labourMode === 'sqft' || j.labourMode === 'thousand' ? j.labourMode : 'days',
      contractRate: Number(j.contractRate) || 0
    })),
    currentJobId: jobs.some((j) => j.id === r.currentJobId) ? r.currentJobId! : jobs[0]?.id ?? null,
    prices: migratePrices({ ...d.prices, ...(r.prices ?? {}) }),
    assumptions: sanitizeAssumptions(r.assumptions),
    settings: { ...d.settings, ...(r.settings ?? {}) },
    drafts: { ...d.drafts, ...(r.drafts ?? {}) },
    kind: r.kind === 'plaster' || r.kind === 'slab' ? r.kind : 'wall',
    editingId: null
  };
}

/** Older versions priced sand/aggregate per m³; convert those to per cft (1 m³ = 35.3147 cft). */
export function migratePrices(p: Prices): Prices {
  const out = { ...p };
  const fix = (u: 'sandUnit' | 'aggUnit', k: 'sand' | 'aggregate') => {
    if ((out[u] as string) === 'm3') { out[k] = Math.round(out[k] / CFT_PER_M3); out[u] = 'cft'; }
    else if (out[u] !== 'tipper' && out[u] !== 'cft') out[u] = 'tipper';
  };
  fix('sandUnit', 'sand');
  fix('aggUnit', 'aggregate');
  return out;
}
