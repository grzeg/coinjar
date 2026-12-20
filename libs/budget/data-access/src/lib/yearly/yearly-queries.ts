import { computeYearlySummary } from '@coinjar/shared-domain';
import { toDateKey } from '@coinjar/shared-util';
import { useCategories } from '../categories/categories-queries';
import { useYearTransactions } from '../transactions/transactions-queries';

// Isolated so "today" is read once per render, outside the pure calculation.
const todayKey = () => toDateKey(new Date());

/** The yearly summary of one year ('YYYY'): queries in, `computeYearlySummary` result out. */
export function useYearlySummary(year: string) {
  const categories = useCategories();
  const transactions = useYearTransactions(year);

  const summary =
    categories.data && transactions.data
      ? computeYearlySummary({
          year: Number(year),
          today: todayKey(),
          categories: categories.data,
          transactions: transactions.data,
        })
      : undefined;

  return {
    summary,
    isPending: categories.isPending || transactions.isPending,
    isError: categories.isError || transactions.isError,
    refetch: () => Promise.all([categories.refetch(), transactions.refetch()]),
  };
}
