import { dayOfMonth, daysInMonth, monthKeyOf } from '@coinjar/shared-util';
import { buildCategoryTree } from '../categories/category-tree.js';
import type { Category, CategoryType } from '../schemas/category.js';
import type { Transaction } from '../schemas/transaction.js';

export interface DailyGridInput {
  /** 'YYYY-MM' */
  month: string;
  categories: readonly Category[];
  transactions: readonly Transaction[];
}

export interface DailyGridRow {
  categoryId: string;
  name: string;
  type: CategoryType;
  archived: boolean;
  /** Grosze per day: index 0 is the 1st. Always `daysInMonth` long. */
  days: number[];
  total: number;
  /** Subcategories; empty for leaves. A parent row holds the sums of its children. */
  children: DailyGridRow[];
}

export interface DailyTotals {
  days: number[];
  total: number;
}

export interface DailyGrid {
  daysInMonth: number;
  /** Top-level categories (with subcategories), sorted by `order`. */
  rows: DailyGridRow[];
  income: DailyTotals;
  expenses: DailyTotals;
  /** Income − expenses, per day and in total. */
  balance: DailyTotals;
}

const emptyDays = (length: number) => Array.from({ length }, () => 0);

const sumDays = (rows: readonly { days: number[] }[], length: number) =>
  rows.reduce(
    (sum, row) => sum.map((value, index) => value + (row.days[index] ?? 0)),
    emptyDays(length),
  );

const total = (days: readonly number[]) => days.reduce((a, b) => a + b, 0);

function toTotals(days: number[]): DailyTotals {
  return { days, total: total(days) };
}

// Archived categories stay visible only when they carry data this month.
const isVisible = (row: DailyGridRow) =>
  !row.archived || row.total !== 0 || row.children.length > 0;

/**
 * The "day by day" grid (CLAUDE.md section 7): amounts per category and day of
 * one month, with sums per row, per type and for the balance. Pure: the same
 * input always gives the same grid. Transactions of other months and on
 * categories outside the tree are ignored.
 */
export function computeDailyGrid(input: DailyGridInput): DailyGrid {
  const { month, categories } = input;
  const length = daysInMonth(month);

  // category id -> amounts per day
  const byCategory = new Map<string, number[]>();
  for (const transaction of input.transactions) {
    if (monthKeyOf(transaction.date) !== month) continue;
    const days = byCategory.get(transaction.categoryId) ?? emptyDays(length);
    const index = dayOfMonth(transaction.date) - 1;
    days[index] = (days[index] ?? 0) + transaction.amount;
    byCategory.set(transaction.categoryId, days);
  }

  const leafRow = (category: Category): DailyGridRow => {
    const days = byCategory.get(category.id) ?? emptyDays(length);
    return {
      categoryId: category.id,
      name: category.name,
      type: category.type,
      archived: category.archived,
      days,
      total: total(days),
      children: [],
    };
  };

  const rows = buildCategoryTree(categories)
    .map(({ category, children }) => {
      if (children.length === 0) return leafRow(category);
      const childRows = children.map(leafRow).filter(isVisible);
      const days = sumDays(childRows, length);
      return {
        categoryId: category.id,
        name: category.name,
        type: category.type,
        archived: category.archived,
        days,
        total: total(days),
        children: childRows,
      };
    })
    .filter(isVisible);

  const income = sumDays(
    rows.filter((row) => row.type === 'income'),
    length,
  );
  const expenses = sumDays(
    rows.filter((row) => row.type === 'expense'),
    length,
  );

  return {
    daysInMonth: length,
    rows,
    income: toTotals(income),
    expenses: toTotals(expenses),
    balance: toTotals(
      income.map((value, index) => value - (expenses[index] ?? 0)),
    ),
  };
}
