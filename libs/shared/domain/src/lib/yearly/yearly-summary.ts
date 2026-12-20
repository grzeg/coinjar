import { monthKeyOf, parseMonthKey } from '@coinjar/shared-util';
import {
  aggregateRows,
  sumOf,
  sumValues,
  zeros,
  type AggregatedRow,
} from '../categories/aggregate-rows.js';
import type { Category, CategoryType } from '../schemas/category.js';
import type { Transaction } from '../schemas/transaction.js';

export interface YearlySummaryInput {
  year: number;
  /** Today as 'YYYY-MM-DD'. Passed in (not read from the clock) to keep the function pure. */
  today: string;
  categories: readonly Category[];
  transactions: readonly Transaction[];
}

export interface YearlyRow {
  categoryId: string;
  name: string;
  type: CategoryType;
  archived: boolean;
  /** Grosze per month: index 0 is January. Always 12 long. */
  months: number[];
  total: number;
  /** total / monthsElapsed, rounded to a whole grosz. */
  average: number;
  /** Subcategories; empty for leaves. A parent row holds the sums of its children. */
  children: YearlyRow[];
}

export interface YearlyTotals {
  months: number[];
  total: number;
  average: number;
}

export interface YearlySummary {
  year: number;
  /**
   * How many months the average is taken over: 12 for a past year, the number
   * of the current month for the current year (so January–March of a running
   * year is averaged over 3, not diluted over 12), 0 for a future year.
   */
  monthsElapsed: number;
  /** Top-level categories (with subcategories), sorted by `order`. */
  rows: YearlyRow[];
  income: YearlyTotals;
  expenses: YearlyTotals;
  /** Income − expenses per month, and in total. */
  balance: YearlyTotals;
}

const MONTHS = 12;

function elapsedMonths(year: number, today: string): number {
  const { year: currentYear, month } = parseMonthKey(monthKeyOf(today));
  if (year < currentYear) return MONTHS;
  return year === currentYear ? month : 0;
}

/**
 * The yearly summary (CLAUDE.md section 6): amounts per category and month of
 * one year, with a total and a monthly average per row, and income, expenses
 * and balance shown separately. Pure and independent of where the transactions
 * came from (later it may come from the database instead).
 */
export function computeYearlySummary(input: YearlySummaryInput): YearlySummary {
  const { year, categories } = input;
  const monthsElapsed = elapsedMonths(year, input.today);
  const average = (total: number) =>
    monthsElapsed === 0 ? 0 : Math.round(total / monthsElapsed);

  const byCategory = new Map<string, number[]>();
  for (const transaction of input.transactions) {
    const key = monthKeyOf(transaction.date);
    const { year: transactionYear, month } = parseMonthKey(key);
    if (transactionYear !== year) continue;
    const months = byCategory.get(transaction.categoryId) ?? zeros(MONTHS);
    months[month - 1] = (months[month - 1] ?? 0) + transaction.amount;
    byCategory.set(transaction.categoryId, months);
  }

  const toYearlyRow = (row: AggregatedRow): YearlyRow => ({
    categoryId: row.categoryId,
    name: row.name,
    type: row.type,
    archived: row.archived,
    months: row.values,
    total: row.total,
    average: average(row.total),
    children: row.children.map(toYearlyRow),
  });
  const toTotals = (months: number[]): YearlyTotals => {
    const total = sumOf(months);
    return { months, total, average: average(total) };
  };

  const rows = aggregateRows(categories, byCategory, MONTHS).map(toYearlyRow);
  const ofType = (type: CategoryType) =>
    sumValues(
      rows
        .filter((row) => row.type === type)
        .map((row) => ({ values: row.months })),
      MONTHS,
    );
  const income = ofType('income');
  const expenses = ofType('expense');

  return {
    year,
    monthsElapsed,
    rows,
    income: toTotals(income),
    expenses: toTotals(expenses),
    balance: toTotals(
      income.map((value, index) => value - (expenses[index] ?? 0)),
    ),
  };
}
