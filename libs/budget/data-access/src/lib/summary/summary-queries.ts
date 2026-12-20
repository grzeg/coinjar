import { computeMonthlySummary } from '@coinjar/shared-domain';
import { toDateKey } from '@coinjar/shared-util';
import { useCategories } from '../categories/categories-queries';
import { usePlan } from '../plan/plan-queries';
import { useTransactions } from '../transactions/transactions-queries';

// Isolated so "today" is read once per render, outside the pure calculation.
const todayKey = () => toDateKey(new Date());

/**
 * Monthly summary (CLAUDE.md section 6) from the three queries it depends on.
 * The maths lives in `computeMonthlySummary`; this hook only wires data in,
 * so the views just display the result.
 */
export function useMonthlySummary(month: string) {
  const categories = useCategories();
  const transactions = useTransactions(month);
  const plan = usePlan(month);

  const summary =
    categories.data && transactions.data && plan.data
      ? computeMonthlySummary({
          month,
          today: todayKey(),
          categories: categories.data,
          transactions: transactions.data,
          planEntries: plan.data,
        })
      : undefined;

  return {
    summary,
    isPending: categories.isPending || transactions.isPending || plan.isPending,
    isError: categories.isError || transactions.isError || plan.isError,
    refetch: () =>
      Promise.all([
        categories.refetch(),
        transactions.refetch(),
        plan.refetch(),
      ]),
  };
}
