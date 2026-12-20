import { dayOfMonth, daysInMonth, monthKeyOf } from '@coinjar/shared-util';
import {
  aggregateRows,
  sumOf,
  sumValues,
  zeros,
  type AggregatedRow,
} from '../categories/aggregate-rows.js';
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

const toTotals = (days: number[]): DailyTotals => ({
  days,
  total: sumOf(days),
});

const toGridRow = (row: AggregatedRow): DailyGridRow => ({
  categoryId: row.categoryId,
  name: row.name,
  type: row.type,
  archived: row.archived,
  days: row.values,
  total: row.total,
  children: row.children.map(toGridRow),
});

/**
 * The "day by day" grid (CLAUDE.md section 7): amounts per category and day of
 * one month, with sums per row, per type and for the balance. Pure: the same
 * input always gives the same grid. Transactions of other months and on
 * categories outside the tree are ignored.
 */
export function computeDailyGrid(input: DailyGridInput): DailyGrid {
  const { month, categories } = input;
  const length = daysInMonth(month);

  const byCategory = new Map<string, number[]>();
  for (const transaction of input.transactions) {
    if (monthKeyOf(transaction.date) !== month) continue;
    const days = byCategory.get(transaction.categoryId) ?? zeros(length);
    const index = dayOfMonth(transaction.date) - 1;
    days[index] = (days[index] ?? 0) + transaction.amount;
    byCategory.set(transaction.categoryId, days);
  }

  const rows = aggregateRows(categories, byCategory, length).map(toGridRow);
  const income = sumValues(
    rows
      .filter((row) => row.type === 'income')
      .map((row) => ({ values: row.days })),
    length,
  );
  const expenses = sumValues(
    rows
      .filter((row) => row.type === 'expense')
      .map((row) => ({ values: row.days })),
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
