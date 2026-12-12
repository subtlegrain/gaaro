import { describe, it, expect } from 'vitest';
import { adToBs, bsToAd, fmtBs } from '../src/core/bsdate';

const P = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };

// Pairs required by the brief; nepali-date-converter@3.4.2 agrees with all of them.
const pairs: [string, string][] = [
  ['2080-01-01', '2023-04-14'],
  ['2081-01-01', '2024-04-13'],
  ['2082-01-01', '2025-04-14'],
  ['2072-01-12', '2015-04-25'],
  ['2072-06-03', '2015-09-20']
];

describe('BS ↔ AD', () => {
  for (const [bs, ad] of pairs) {
    it(`${bs} BS = ${ad} AD`, () => {
      expect(bsToAd(P(bs))).toEqual(P(ad));
      expect(adToBs(P(ad))).toEqual(P(bs));
    });
  }
  it('formats', () => {
    expect(fmtBs({ y: 2083, m: 9, d: 27 }, 'ne')).toBe('२०८३ पुस २७');
    expect(fmtBs({ y: 2083, m: 9, d: 27 }, 'en')).toBe('27 Poush 2083');
  });
});
