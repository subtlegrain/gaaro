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
const A2 = A;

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
    // 15,534 + 2 bags × 850 = 1,700 + sand 13.983 cft = 0.13983 tipper × 15,000 = 2,097.45 → 2,097 + 5,000
    expect(q.totalPaisa).toBe(q.lines.reduce((s, l) => s + l.amountPaisa, 0));
    expect(q.totalPaisa).toBe(1553400 + 170000 + 209700 + 500000);
  });
  it('letterhead, validity (+15 days), basis from real values, exclusions', () => {
    expect(q.mistriName).toBe('दिल बहादुर');
    expect(q.mistriPhone).toBe('९८०००००००००'.slice(0, 10));
    // 2025-12-27 + 15 days = 2026-01-11 = 2082 Poush 27
    expect(q.validUntil).toBe('यो दर २०८२ पुस २७ सम्म मात्र मान्य');
    expect(q.basis).toBe('इँटा २३०×११०×५५ मिमि · गारो मसला १:६ · ५% खेर जोडिएको');
    expect(q.exclusions).toBe('डन्डी, ढुवानी, पानी र फर्मा यसमा छैन');
    expect(q.materialTotal).toBe('रु १९,३३१');
    expect(q.labourTotal).toBe('रु ५,०००');
  });
  it('basis lists plaster ratio and split wastage when they differ', () => {
    const j2: Job = { ...job, items: [...job.items, { id: 'p', kind: 'plaster', L: 3000, H: 2700, sides: 2, t: 12, mortarSand: 4, openings: [] }] };
    const q2 = buildQuote(j2, prices, { ...A, materialWastePct: 3 }, settings, new Date(2025, 11, 27, 10));
    expect(q2.basis).toBe('इँटा २३०×११०×५५ मिमि · गारो मसला १:६ · प्लास्टर १:४ · इँटा ५%, अरू सामान ३% खेर जोडिएको');
  });
  it('plain text for Viber/WhatsApp', () => {
    const txt = quoteText(q);
    expect(txt.startsWith('दिल बहादुर · ९८००००००००')).toBe(true);
    expect(txt).toContain('लागत इस्टिमेट — रामको घर');
    expect(txt).toContain('मिति: २०८२ पुस १२');
    expect(txt).toContain('• इँटा: ८६३ गोटा × रु १८ = रु १५,५३४');
    expect(txt).toContain('जम्मा: रु २४,३३१');
    expect(txt).toContain('सामानको जम्मा: रु १९,३३१');
    expect(txt).toContain('यो दर २०८२ पुस २७ सम्म मात्र मान्य');
    expect(txt).toContain('डन्डी, ढुवानी, पानी र फर्मा यसमा छैन');
    expect(txt.trim().endsWith('अनुमान मात्र — संरचनाको लागि इन्जिनियरसँग सल्लाह गर्नुहोस्')).toBe(true);
  });
  it('English', () => {
    const txt = quoteText(buildQuote(job, prices, A, { ...settings, lang: 'en' }, new Date(2025, 11, 27, 10)));
    expect(txt).toContain('Date: 12 Poush 2082');
    expect(txt).toContain('Total: Rs 24,331');
  });
});
