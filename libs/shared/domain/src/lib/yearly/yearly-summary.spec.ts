import type { Category } from '../schemas/category.js';
import type { Transaction } from '../schemas/transaction.js';
import { computeYearlySummary } from './yearly-summary.js';

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const category = (
  n: number,
  name: string,
  over: Partial<Category> = {},
): Category => ({
  id: id(n),
  name,
  type: 'expense',
  parentId: null,
  order: n,
  archived: false,
  ...over,
});
const tx = (
  n: number,
  date: string,
  amount: number,
  categoryN: number,
): Transaction => ({
  id: id(100 + n),
  date,
  amount,
  categoryId: id(categoryN),
});

const categories = [
  category(1, 'Wynagrodzenie', { type: 'income' }),
  category(2, 'Jedzenie'),
  category(3, 'Kawa', { parentId: id(2), order: 0 }),
  category(4, 'Jedzenie dom', { parentId: id(2), order: 1 }),
];

const transactions = [
  tx(1, '2026-01-10', 500000, 1),
  tx(2, '2026-02-10', 500000, 1),
  tx(3, '2026-03-10', 520000, 1),
  tx(4, '2026-01-05', 1000, 3),
  tx(5, '2026-01-20', 2000, 3),
  tx(6, '2026-03-02', 9000, 4),
  tx(7, '2025-12-31', 7777, 3), // other year: ignored
  tx(8, '2027-01-01', 8888, 3), // other year: ignored
  tx(9, '2026-02-02', 100, 999), // unknown category: ignored
];

const run = (today: string, year = 2026) =>
  computeYearlySummary({ year, today, categories, transactions });

describe('computeYearlySummary', () => {
  const summary = run('2026-04-15');
  const row = (name: string) => summary.rows.find((r) => r.name === name);

  it('sums transactions into the month of their date, ignoring other years and unknown categories', () => {
    expect(row('Wynagrodzenie')?.months.slice(0, 4)).toEqual([
      500000, 500000, 520000, 0,
    ]);
    expect(row('Jedzenie')?.children[0]?.months[0]).toBe(3000);
    expect(summary.expenses.total).toBe(3000 + 9000);
  });

  it('has twelve months in every row', () => {
    expect(row('Jedzenie')?.months).toHaveLength(12);
    expect(summary.balance.months).toHaveLength(12);
  });

  it('gives a parent the sums of its subcategories', () => {
    expect(row('Jedzenie')?.months.slice(0, 3)).toEqual([3000, 0, 9000]);
    expect(row('Jedzenie')?.total).toBe(12000);
  });

  it('shows income, expenses and balance separately, month by month', () => {
    expect(summary.income.months.slice(0, 3)).toEqual([500000, 500000, 520000]);
    expect(summary.expenses.months.slice(0, 3)).toEqual([3000, 0, 9000]);
    expect(summary.balance.months.slice(0, 3)).toEqual([
      497000, 500000, 511000,
    ]);
    expect(summary.balance.total).toBe(1520000 - 12000);
  });

  it('averages over the months that have passed in the current year', () => {
    expect(summary.monthsElapsed).toBe(4);
    expect(row('Wynagrodzenie')?.average).toBe(Math.round(1520000 / 4));
    expect(summary.balance.average).toBe(Math.round(1508000 / 4));
  });

  it('averages over all twelve months for a past year', () => {
    const past = run('2027-02-01');
    expect(past.monthsElapsed).toBe(12);
    expect(past.rows.find((r) => r.name === 'Wynagrodzenie')?.average).toBe(
      Math.round(1520000 / 12),
    );
  });

  it('has no average for a future year (nothing has elapsed)', () => {
    const future = run('2025-06-01');
    expect(future.monthsElapsed).toBe(0);
    expect(future.balance.average).toBe(0);
  });

  it('counts the current month in full, also on its first day', () => {
    expect(run('2026-03-01').monthsElapsed).toBe(3);
  });

  it('is all zeros for a year without transactions', () => {
    const empty = computeYearlySummary({
      year: 2030,
      today: '2030-12-31',
      categories,
      transactions,
    });
    expect(empty.balance.total).toBe(0);
    expect(empty.rows.every((r) => r.total === 0)).toBe(true);
  });

  it('hides archived categories without data and shows those with data', () => {
    const withArchived = [
      ...categories,
      category(5, 'Stara', { archived: true }),
    ];
    const hidden = computeYearlySummary({
      year: 2026,
      today: '2026-04-15',
      categories: withArchived,
      transactions,
    });
    const shown = computeYearlySummary({
      year: 2026,
      today: '2026-04-15',
      categories: withArchived,
      transactions: [...transactions, tx(10, '2026-02-01', 100, 5)],
    });
    expect(hidden.rows.map((r) => r.name)).not.toContain('Stara');
    expect(shown.rows.map((r) => r.name)).toContain('Stara');
  });
});
