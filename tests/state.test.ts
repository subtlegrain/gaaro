import { describe, it, expect } from 'vitest';
import { defaultState, saveDraft, editItem, removeItem, currentJob, hydrate, plasterFromWall, newJob, deleteJob } from '../src/core/state';
import { ftInToMm } from '../src/core/units';

function withWall() {
  let s = defaultState();
  s = { ...s, drafts: { ...s.drafts, wall: { ...s.drafts.wall, L: ftInToMm(10, 0), H: ftInToMm(9, 0) } } };
  return saveDraft(s, 'साइट १');
}

describe('state', () => {
  it('first save creates a site and keeps thickness/height for the next wall', () => {
    const s = withWall();
    expect(s.jobs).toHaveLength(1);
    expect(currentJob(s)!.items).toHaveLength(1);
    expect(s.drafts.wall.L).toBe(0);
    expect(s.drafts.wall.H).toBe(ftInToMm(9, 0));
    expect(s.drafts.wall.thick).toBe('one');
  });
  it('empty draft is not saved', () => {
    const s = saveDraft(withWall(), 'x');
    expect(currentJob(s)!.items).toHaveLength(1);
  });
  it('edit replaces in place', () => {
    let s = withWall();
    const id = currentJob(s)!.items[0].id;
    s = editItem(s, id);
    s = { ...s, drafts: { ...s.drafts, wall: { ...s.drafts.wall, L: ftInToMm(12, 0) } } };
    s = saveDraft(s, 'x');
    const items = currentJob(s)!.items;
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(id);
    expect((items[0] as any).L).toBeCloseTo(ftInToMm(12, 0));
  });
  it('plaster from wall copies face and openings', () => {
    let s = withWall();
    const id = currentJob(s)!.items[0].id;
    s = plasterFromWall(s, id);
    expect(s.kind).toBe('plaster');
    expect(s.drafts.plaster.L).toBeCloseTo(ftInToMm(10, 0));
  });
  it('remove and delete job', () => {
    let s = withWall();
    s = removeItem(s, currentJob(s)!.items[0].id);
    expect(currentJob(s)!.items).toHaveLength(0);
    s = newJob(s, 'B');
    expect(s.jobs).toHaveLength(2);
    s = deleteJob(s, s.currentJobId!);
    expect(s.jobs).toHaveLength(1);
    expect(s.currentJobId).toBe(s.jobs[0].id);
  });
  it('hydrate survives garbage', () => {
    expect(hydrate(null).jobs).toEqual([]);
    expect(hydrate({ jobs: [{ bad: 1 }], assumptions: { joint: -5 } }).assumptions.joint).toBe(10);
    const s = withWall();
    expect(hydrate(JSON.parse(JSON.stringify(s))).jobs[0].items).toHaveLength(1);
  });
});
