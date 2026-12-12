import { describe, it, expect } from 'vitest';
import { ftInToMm, mmToFtIn, m3ToCft, cftToM3, m2ToSqft } from '../src/core/units';
import { fmtLen } from '../src/core/describe';

describe('units', () => {
  it('feet-inch → mm is exact', () => {
    expect(ftInToMm(1, 0)).toBe(304.8);
    expect(ftInToMm(10, 6)).toBeCloseTo(3200.4, 6);
  });
  it('round-trips feet-inch through mm', () => {
    for (let ft = 0; ft < 40; ft++) for (const inch of [0, 0.5, 3, 6, 9.5, 11.5]) {
      expect(mmToFtIn(ftInToMm(ft, inch))).toEqual({ ft, inch });
    }
  });
  it('round-trips metres through feet-inch within half an inch', () => {
    for (const m of [0.5, 1, 2.75, 3.048, 7.3]) {
      const { ft, inch } = mmToFtIn(m * 1000);
      expect(Math.abs(ftInToMm(ft, inch) - m * 1000)).toBeLessThanOrEqual(25.4 / 4 + 1e-9);
    }
  });
  it('11.75 inch rounds up to the next foot, not 12"', () => {
    expect(mmToFtIn(ftInToMm(4, 11.8))).toEqual({ ft: 5, inch: 0 });
  });
  it('volume and area', () => {
    expect(m3ToCft(1)).toBeCloseTo(35.3147, 4);
    expect(cftToM3(m3ToCft(2.5))).toBeCloseTo(2.5, 12);
    expect(m2ToSqft(1)).toBeCloseTo(10.7639, 4);
  });
  it('labels', () => {
    expect(fmtLen(ftInToMm(10, 6), 'ne', 'ftin')).toBe('१०\'-६"');
    expect(fmtLen(ftInToMm(10, 6), 'en', 'm')).toBe('3.2 m');
  });
});
