import { parseMonthKey } from './month.js';

const monthFormatter = new Intl.DateTimeFormat('pl-PL', {
  month: 'long',
  year: 'numeric',
});

/** 'YYYY-MM' -> 'wrzesień 2026'. */
export function formatMonthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return monthFormatter.format(new Date(year, month - 1, 1));
}
