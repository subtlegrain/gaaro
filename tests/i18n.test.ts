import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ne } from '../src/core/strings.ne';
import { en } from '../src/core/strings.en';
import { tr } from '../src/core/i18n';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
  });
}

describe('i18n', () => {
  it('both languages have exactly the same keys, none empty', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ne).sort());
    for (const [k, v] of Object.entries(ne)) expect(v, 'ne.' + k).not.toBe('');
    for (const [k, v] of Object.entries(en)) expect(v, 'en.' + k).not.toBe('');
  });
  it('every literal key used in the source exists', () => {
    const used = new Set<string>();
    for (const f of files('src')) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\bt(?:r)?\((?:[a-z]+,\s*)?'([a-zA-Z0-9_]+)'/g)) used.add(m[1]);
      if (f.includes('ui')) for (const m of src.matchAll(/key:\s*'([a-zA-Z0-9_]+)'/g)) used.add(m[1]);
    }
    const missing = [...used].filter((k) => !(k in ne) && !(k in en));
    expect(missing).toEqual([]);
    expect(used.size).toBeGreaterThan(40);
  });
  it('dynamic key families exist for every value', () => {
    for (const k of ['wall', 'plaster', 'slab']) expect(ne).toHaveProperty('kind_' + k);
    for (const k of ['door', 'mainDoor', 'window', 'smallWindow', 'vent', 'custom']) expect(en).toHaveProperty('op_' + k);
    for (const k of ['half', 'one', 'oneHalf']) expect(en).toHaveProperty('thick_' + k);
    for (const k of ['piece', 'bag', 'tipper', 'm3', 'day']) expect(en).toHaveProperty('u_' + k);
  });
  it('slots fill', () => {
    expect(tr('ne', 'itemsCount', { n: '३' })).toBe('३ वटा काम');
    expect(tr('en', 'defaultSite', { n: 2 })).toBe('Site 2');
  });
  it('the disclaimer is word-for-word', () => {
    expect(ne.disclaimer).toBe('अनुमान मात्र — संरचनाको लागि इन्जिनियरसँग सल्लाह गर्नुहोस्');
  });
});
