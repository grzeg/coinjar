import { formatMonthLabel } from './month-label.js';

describe('formatMonthLabel', () => {
  it('formats a month key in Polish', () => {
    expect(formatMonthLabel('2026-09')).toBe('wrzesień 2026');
    expect(formatMonthLabel('2027-01')).toBe('styczeń 2027');
  });

  it('throws on an invalid key', () => {
    expect(() => formatMonthLabel('2026-13')).toThrow(RangeError);
  });
});
