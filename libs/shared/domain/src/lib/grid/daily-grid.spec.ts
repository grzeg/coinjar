import type { Category } from '../schemas/category.js';
import type { Transaction } from '../schemas/transaction.js';
import { computeDailyGrid } from './daily-grid.js';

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
  category(5, 'Kościół'),
];

describe('computeDailyGrid', () => {
  const transactions = [
    tx(1, '2026-09-10', 500000, 1),
    tx(2, '2026-09-03', 1250, 3),
    tx(3, '2026-09-03', 800, 3),
    tx(4, '2026-09-03', 9000, 4),
    tx(5, '2026-09-24', 4000, 4),
    tx(6, '2026-08-31', 7777, 3), // other month: ignored
    tx(7, '2026-09-05', 100, 999), // unknown category: ignored
  ];
  const grid = computeDailyGrid({ month: '2026-09', categories, transactions });
  const row = (name: string) => grid.rows.find((r) => r.name === name);

  it('has one slot per day of the month', () => {
    expect(grid.daysInMonth).toBe(30);
    expect(row('Wynagrodzenie')?.days).toHaveLength(30);
    expect(
      computeDailyGrid({ month: '2028-02', categories, transactions: [] })
        .daysInMonth,
    ).toBe(29);
  });

  it('sums several transactions of one category on one day', () => {
    expect(row('Jedzenie')?.children[0]?.days[2]).toBe(2050);
  });

  it('gives parents the sums of their subcategories, per day and in total', () => {
    const parent = row('Jedzenie');
    expect(parent?.days[2]).toBe(2050 + 9000);
    expect(parent?.days[23]).toBe(4000);
    expect(parent?.total).toBe(2050 + 9000 + 4000);
  });

  it('keeps top-level leaves as plain rows', () => {
    expect(row('Wynagrodzenie')?.children).toEqual([]);
    expect(row('Wynagrodzenie')?.days[9]).toBe(500000);
  });

  it('ignores other months and unknown categories', () => {
    expect(grid.expenses.total).toBe(2050 + 9000 + 4000);
  });

  it('totals income, expenses and the balance per day', () => {
    expect(grid.income.days[9]).toBe(500000);
    expect(grid.expenses.days[2]).toBe(11050);
    expect(grid.balance.days[9]).toBe(500000);
    expect(grid.balance.days[2]).toBe(-11050);
    expect(grid.balance.total).toBe(500000 - 15050);
  });

  it('keeps categories without data (the grid is a form too) but hides empty archived ones', () => {
    const withArchived = [
      ...categories,
      category(6, 'Stara', { archived: true }),
    ];
    const result = computeDailyGrid({
      month: '2026-09',
      categories: withArchived,
      transactions,
    });
    expect(result.rows.map((r) => r.name)).toContain('Kościół');
    expect(result.rows.map((r) => r.name)).not.toContain('Stara');
  });

  it('shows an archived category that still has data this month', () => {
    const archived = categories.map((c) =>
      c.id === id(5) ? { ...c, archived: true } : c,
    );
    const hidden = computeDailyGrid({
      month: '2026-09',
      categories: archived,
      transactions,
    });
    const shown = computeDailyGrid({
      month: '2026-09',
      categories: archived,
      transactions: [...transactions, tx(8, '2026-09-01', 100, 5)],
    });
    expect(hidden.rows.map((r) => r.name)).not.toContain('Kościół');
    expect(shown.rows.map((r) => r.name)).toContain('Kościół');
  });

  it('is all zeros for an empty month', () => {
    const empty = computeDailyGrid({
      month: '2026-09',
      categories,
      transactions: [],
    });
    expect(empty.balance.total).toBe(0);
    expect(empty.rows.every((r) => r.total === 0)).toBe(true);
  });
});
