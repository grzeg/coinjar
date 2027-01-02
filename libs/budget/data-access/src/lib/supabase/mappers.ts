// The only place that knows the database shape (CLAUDE.md section 14.1).
// Rows are validated with Zod on the way in.
import {
  budgetPlanEntrySchema,
  categorySchema,
  transactionSchema,
  type BudgetPlanEntry,
  type Category,
  type CategoryPatch,
  type NewCategory,
  type NewTransaction,
  type Transaction,
} from '@coinjar/shared-domain';
import type { Tables, TablesUpdate } from './database.types';

export const toMonthDate = (month: string) => `${month}-01`;

export function categoryFromRow(row: Tables<'categories'>): Category {
  return categorySchema.parse({
    id: row.id,
    name: row.name,
    type: row.type,
    parentId: row.parent_id,
    order: row.sort_order,
    archived: row.archived,
    color: row.color ?? undefined,
  });
}

export function categoryToRow(category: NewCategory, householdId: string) {
  return {
    household_id: householdId,
    name: category.name,
    type: category.type,
    parent_id: category.parentId,
    sort_order: category.order,
    archived: category.archived,
    color: category.color ?? null,
  };
}

/** Absent fields stay `undefined`, which JSON drops: the column is untouched. */
export function categoryPatchToRow(
  patch: CategoryPatch,
): TablesUpdate<'categories'> {
  return {
    name: patch.name,
    sort_order: patch.order,
    archived: patch.archived,
    color: patch.color,
  };
}

export function transactionFromRow(row: Tables<'transactions'>): Transaction {
  return transactionSchema.parse({
    id: row.id,
    date: row.date,
    amount: row.amount,
    categoryId: row.category_id,
    note: row.note ?? undefined,
    memberId: row.member_id ?? undefined,
  });
}

/** Only the columns a client may update; a cleared note becomes NULL. */
export function transactionToRow(transaction: NewTransaction) {
  return {
    date: transaction.date,
    amount: transaction.amount,
    category_id: transaction.categoryId,
    note: transaction.note ?? null,
    member_id: transaction.memberId ?? null,
  };
}

export function planEntryFromRow(
  row: Tables<'budget_plan_entries'>,
): BudgetPlanEntry {
  return budgetPlanEntrySchema.parse({
    month: row.month.slice(0, 7),
    categoryId: row.category_id,
    planned: row.planned,
  });
}

export function planEntryToRow(entry: BudgetPlanEntry, householdId: string) {
  return {
    household_id: householdId,
    month: toMonthDate(entry.month),
    category_id: entry.categoryId,
    planned: entry.planned,
  };
}
