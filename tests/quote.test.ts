import { describe, it, expect } from 'vitest';
import { buildQuote, quoteText } from '../src/core/quote';
import { DEFAULT_ASSUMPTIONS as A } from '../src/core/assumptions';
import { defaultState } from '../src/core/state';
import { ftInToMm } from '../src/core/units';
import type { Job } from '../src/core/types';

const job: Job = {
  id: 'j', name: 'रामको घर', owner: 'राम', createdAt: 0, labourDays: 2,
  items: [{ id: 'w', kind: 'wall', L: ftInToMm(10, 0), H: ftInToMm(9, 0), thick: 'one', mortarSand: 6,
    openings: [{ id: 'd', preset: 'door', w: ftInToMm(3, 0), h: ftInToMm(7, 0), sill: 0, count: 1 }] }]
};
const prices = { brick: 1800, cement: 85000, sand: 1500000, sandUnit: 'tipper' as const, aggregate: 0, aggUnit: 'tipper' as const, labourDay: 250000 };

describe('quote', () => {
  const s = defaultState();
  const settings = { ...s.settings, mistriName: 'दिल बहादुर', mistriPhone: '9800000000' };
  // 2025-12-27 is 2082 Poush 12 BS
  const q = buildQuote(job, prices, A, settings, new Date(2025, 11, 27, 10));
  it('itemised in रु with a BS date', () => {
    expect(q.date).toBe('२०८२ पुस १२');
    expect(q.lines.map((l) => l.label)).toEqual(['इँटा', 'सिमेन्ट', 'बालुवा', 'ज्याला']);
    expect(q.lines[0].qty).toBe('८६३ गोटा');
    expect(q.lines[0].amount).toBe('रु १५,५३४');
  });
  it('total = sum of lines', () => {
    // 15,534 + 2,550 + sand 0.45018 m³ × 1.05 = 0.47269 m³ = 16.693 cft = 0.16693 tipper × 15,000 = 2,503.91 + 5,000
    expect(q.totalPaisa).toBe(q.lines.reduce((s, l) => s + l.amountPaisa, 0));
    expect(q.totalPaisa).toBe(1553400 + 255000 + 250391 + 500000);
  });
  it('plain text for Viber/WhatsApp', () => {
    const txt = quoteText(q);
    expect(txt).toContain('कोटेशन — रामको घर');
    expect(txt).toContain('मिति: २०८२ पुस १२');
    expect(txt).toContain('• इँटा: ८६३ गोटा × रु १८ = रु १५,५३४');
    expect(txt).toContain('जम्मा: रु २५,५८७.९१');
    expect(txt.trim().endsWith('अनुमान मात्र — संरचनाको लागि इन्जिनियरसँग सल्लाह गर्नुहोस्')).toBe(true);
  });
  it('English', () => {
    const txt = quoteText(buildQuote(job, prices, A, { ...settings, lang: 'en' }, new Date(2025, 11, 27, 10)));
    expect(txt).toContain('Date: 12 Poush 2082');
    expect(txt).toContain('Total: Rs 25,587.91');
  });
});
