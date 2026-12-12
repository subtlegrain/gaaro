import { describe, it, expect } from 'vitest';
import { fmtNum, fmtMoney, groupLakh, toDevanagari, toAsciiDigits, parseLooseNumber, parseRupeesToPaisa } from '../src/core/format';

describe('format', () => {
  it('lakh grouping', () => {
    expect(groupLakh('123')).toBe('123');
    expect(groupLakh('1234')).toBe('1,234');
    expect(groupLakh('123456')).toBe('1,23,456');
    expect(groupLakh('12345678')).toBe('1,23,45,678');
  });
  it('Devanagari digits both ways', () => {
    expect(toDevanagari('123456')).toBe('१२३४५६');
    expect(toAsciiDigits('१२३.५')).toBe('123.5');
  });
  it('numbers', () => {
    expect(fmtNum(123456, 'ne')).toBe('१,२३,४५६');
    expect(fmtNum(123456, 'en')).toBe('1,23,456');
    expect(fmtNum(2.5, 'ne', 1)).toBe('२.५');
    expect(fmtNum(3.0, 'en', 2)).toBe('3');
  });
  it('money is integer paisa', () => {
    expect(fmtMoney(12345600, 'ne')).toBe('रु १,२३,४५६');
    expect(fmtMoney(12345650, 'en')).toBe('Rs 1,23,456.50');
    expect(fmtMoney(5, 'en')).toBe('Rs 0.05');
  });
  it('parsing', () => {
    expect(parseLooseNumber('१,२५०')).toBe(1250);
    expect(parseLooseNumber('')).toBeNull();
    expect(parseLooseNumber('abc')).toBeNull();
    expect(parseRupeesToPaisa('18.5')).toBe(1850);
    expect(parseRupeesToPaisa('0.1')).toBe(10);
  });
});
