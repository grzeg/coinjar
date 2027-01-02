// Write rules the database cannot express yet (CLAUDE.md section 14.4), shared
// by the mock API and the Supabase adapter. Each returns a message or null.
import {
  categoryListSchema,
  getLeafCategories,
  type Category,
} from '@coinjar/shared-domain';

export function categoryListProblem(list: Category[]): string | null {
  const result = categoryListSchema.safeParse(list);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Invalid');
}

/** Transactions and plan entries need an existing, active leaf category. */
export function leafProblem(
  categories: Category[],
  categoryId: string,
): string | null {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return 'Kategoria nie istnieje';
  if (category.archived) return 'Kategoria jest zarchiwizowana';
  const isLeaf = getLeafCategories(categories).some((c) => c.id === categoryId);
  return isLeaf ? null : 'Wybierz podkategorię, nie kategorię nadrzędną';
}
