import type { Category, Transaction } from '@coinjar/shared-domain';
import type { TransactionFilters } from '@coinjar/budget-state';

const normalise = (text: string) => text.toLocaleLowerCase('pl').trim();

/**
 * Applies the list filters. The type (income or expense) is not stored on a
 * transaction: it comes from its category (CLAUDE.md section 5). Text matches
 * the note and the category name, ignoring case.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  filters: TransactionFilters,
): Transaction[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const needle = normalise(filters.text);

  return transactions.filter((transaction) => {
    const category = byId.get(transaction.categoryId);
    if (filters.type !== 'all' && category?.type !== filters.type) return false;
    if (
      filters.categoryId !== 'all' &&
      transaction.categoryId !== filters.categoryId
    )
      return false;
    if (needle) {
      const haystack = normalise(
        `${transaction.note ?? ''} ${category?.name ?? ''}`,
      );
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
}

export interface TransactionTotals {
  income: number;
  expenses: number;
  balance: number;
}

/** Sums in grosze (integers): income, expenses and income − expenses. */
export function sumTransactions(
  transactions: readonly Transaction[],
  categories: readonly Category[],
): TransactionTotals {
  const byId = new Map(categories.map((c) => [c.id, c]));
  let income = 0;
  let expenses = 0;
  for (const { categoryId, amount } of transactions) {
    if (byId.get(categoryId)?.type === 'income') income += amount;
    else expenses += amount;
  }
  return { income, expenses, balance: income - expenses };
}
