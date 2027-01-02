import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { budgetKeys } from '../query/budget-keys';
import { budgetApi, type BudgetApi } from '../api/budget-api';

export const planQueryOptions = (month: string) =>
  queryOptions({
    queryKey: budgetKeys.plan(month),
    queryFn: ({ signal }) => budgetApi().getPlan(month, signal),
  });

export const usePlan = (month: string) => useQuery(planQueryOptions(month));

export function useSetPlanEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<BudgetApi['setPlanEntry']>[0]) =>
      budgetApi().setPlanEntry(input),
    onSuccess: (entry) =>
      queryClient.invalidateQueries({ queryKey: budgetKeys.plan(entry.month) }),
  });
}

export function useCopyPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ month, fromMonth }: { month: string; fromMonth: string }) =>
      budgetApi().copyPlan(month, fromMonth),
    onSuccess: (_entries, { month }) =>
      queryClient.invalidateQueries({ queryKey: budgetKeys.plan(month) }),
  });
}
