import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { budgetKeys } from '../query/budget-keys';
import { budgetApi, type BudgetApi } from '../api/budget-api';
import type { CategoryPatch } from '@coinjar/shared-domain';

export const categoriesQueryOptions = () =>
  queryOptions({
    queryKey: budgetKeys.categories(),
    queryFn: ({ signal }) => budgetApi().getCategories(signal),
  });

export const useCategories = () => useQuery(categoriesQueryOptions());

function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: budgetKeys.categories() });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (input: Parameters<BudgetApi['createCategory']>[0]) =>
      budgetApi().createCategory(input),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: CategoryPatch }) =>
      budgetApi().updateCategory(id, patch),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (input: Parameters<BudgetApi['deleteCategory']>[0]) =>
      budgetApi().deleteCategory(input),
    onSuccess: invalidate,
  });
}

/**
 * Applies several category patches at once: reordering (two orders swap) and
 * archiving a parent together with its subcategories. Refreshes the list once,
 * also when only part of the batch succeeded.
 */
export function useBatchUpdateCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (updates: { id: string; patch: CategoryPatch }[]) =>
      Promise.all(
        updates.map(({ id, patch }) => budgetApi().updateCategory(id, patch)),
      ),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: budgetKeys.categories() }),
  });
}
