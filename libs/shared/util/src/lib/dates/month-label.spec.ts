import { formatMonthLabel, formatMonthShort } from './month-label.js';

describe('formatMonthLabel', () => {
  it('formats a month key in Polish', () => {
    expect(formatMonthLabel('2026-09')).toBe('wrzesień 2026');
    expect(formatMonthLabel('2027-01')).toBe('styczeń 2027');
  });

  it('throws on an invalid key', () => {
    expect(() => formatMonthLabel('2026-13')).toThrow(RangeError);
  });
});

describe('formatMonthShort', () => {
  it('abbreviates the month name in Polish', () => {
    expect(formatMonthShort('2026-01')).toBe('sty');
    expect(formatMonthShort('2026-09')).toBe('wrz');
    expect(formatMonthShort('2026-12')).toBe('gru');
  });
});
