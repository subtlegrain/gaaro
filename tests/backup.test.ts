import { describe, it, expect } from 'vitest';
import { toBackupJson, fromBackupJson, toCode, fromCode, qrFits } from '../src/core/backup';
import { defaultState, saveDraft } from '../src/core/state';
import { ftInToMm } from '../src/core/units';

function sample() {
  let s = defaultState();
  s = { ...s, prices: { ...s.prices, brick: 1800 }, drafts: { ...s.drafts, wall: { ...s.drafts.wall, L: ftInToMm(10, 0), H: ftInToMm(9, 0) } } };
  return saveDraft(s, 'साइट १');
}

describe('backup', () => {
  it('JSON round-trip keeps sites, prices, assumptions', () => {
    const s = sample();
    const back = fromBackupJson(toBackupJson(s), defaultState())!;
    expect(back.jobs).toEqual(s.jobs);
    expect(back.prices.brick).toBe(1800);
    expect(back.currentJobId).toBe(s.currentJobId);
  });
  it('lz code round-trip', () => {
    const s = sample();
    const code = toCode(s);
    expect(code).toMatch(/^[A-Za-z0-9+\-$]+$/);
    expect(fromCode(code, defaultState())!.jobs).toEqual(s.jobs);
  });
  it('rejects junk', () => {
    expect(fromBackupJson('{"a":1}', defaultState())).toBeNull();
    expect(fromBackupJson('not json', defaultState())).toBeNull();
    expect(fromCode('zzzz', defaultState())).toBeNull();
  });
  it('QR only for small payloads', () => {
    expect(qrFits(toCode(sample()))).toBe(true);
    expect(qrFits('x'.repeat(5000))).toBe(false);
  });
});
