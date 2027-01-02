import {
  categoryListSchema,
  categoryPatchSchema,
  newCategorySchema,
  newTransactionSchema,
  type Category,
} from '@coinjar/shared-domain';
import { addMonths } from '@coinjar/shared-util';
import type { BudgetApi } from '../api/budget-api';
import { ApiError } from '../http/http-client';
import { categoryListProblem, leafProblem } from '../rules';
import type { BudgetSupabaseClient } from './client';
import {
  categoryFromRow,
  categoryPatchToRow,
  categoryToRow,
  planEntryFromRow,
  planEntryToRow,
  toMonthDate,
  transactionFromRow,
  transactionToRow,
} from './mappers';

// PostgREST caps a response (1000 rows by default) without saying so.
const PAGE_SIZE = 1000;

// Database messages are not shown: they are English and can quote row values.
const ERRORS: Record<string, [status: number, message: string]> = {
  '23503': [409, 'Powiązana pozycja nie istnieje albo jest w użyciu'],
  '23505': [422, 'Taka pozycja już istnieje'],
  '23514': [422, 'Nieprawidłowe dane'],
  '42501': [403, 'Brak dostępu'],
  PGRST116: [404, 'Nie znaleziono'],
};

interface Result<Data> {
  data: Data;
  error: { code: string } | null;
  status: number;
  count?: number | null;
}

// On delete, a foreign key violation means the category is still used.
const DELETE_USED_CATEGORY: typeof ERRORS = {
  '23503': [409, 'Kategoria jest używana: zarchiwizuj ją zamiast usuwać'],
};

/** supabase-js returns errors instead of throwing them. */
function unwrap<Data>(
  { data, error, status }: Result<Data>,
  overrides: typeof ERRORS = {},
): NonNullable<Data> {
  if (error || data === null || data === undefined) {
    const known = error?.code ?? '';
    const [code, message] = overrides[known] ??
      ERRORS[known] ?? [status, 'Błąd połączenia z bazą danych'];
    throw new ApiError(code, message);
  }
  return data;
}

async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<Result<Row[] | null>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const result = await page(rows.length, rows.length + PAGE_SIZE - 1);
    const batch = unwrap(result);
    rows.push(...batch);
    if (batch.length === 0 || rows.length >= (result.count ?? 0)) return rows;
  }
}

function assertValid(problem: string | null): void {
  if (problem) throw new ApiError(422, problem);
}

export function createSupabaseApi(client: BudgetSupabaseClient): BudgetApi {
  // RLS limits the rows to the signed-in user's own membership.
  const householdId = async (): Promise<string> => {
    const rows = unwrap(
      await client.from('household_members').select('household_id').limit(1),
    );
    const id = rows[0]?.household_id;
    if (!id) throw new ApiError(403, 'Brak dostępu');
    return id;
  };

  const getCategories = async (signal?: AbortSignal): Promise<Category[]> => {
    const rows = await fetchAll((from, to) => {
      const query = client
        .from('categories')
        .select('*', { count: 'exact' })
        .order('sort_order')
        .order('id')
        .range(from, to);
      return signal ? query.abortSignal(signal) : query;
    });
    return categoryListSchema.parse(rows.map(categoryFromRow));
  };

  const assertLeaf = async (categoryId: string) =>
    assertValid(leafProblem(await getCategories(), categoryId));

  /** Dates in [from, before), in the order they were entered. */
  const getRange = async (
    from: string,
    before: string,
    signal?: AbortSignal,
  ) => {
    const rows = await fetchAll((first, last) => {
      const query = client
        .from('transactions')
        .select('*', { count: 'exact' })
        .gte('date', from)
        .lt('date', before)
        .order('created_at')
        .order('id')
        .range(first, last);
      return signal ? query.abortSignal(signal) : query;
    });
    return rows.map(transactionFromRow);
  };

  const getPlan: BudgetApi['getPlan'] = async (month, signal) => {
    const rows = await fetchAll((from, to) => {
      const query = client
        .from('budget_plan_entries')
        .select('*', { count: 'exact' })
        .eq('month', toMonthDate(month))
        .order('category_id')
        .range(from, to);
      return signal ? query.abortSignal(signal) : query;
    });
    return rows.map(planEntryFromRow);
  };

  return {
    getCategories,

    async createCategory(input) {
      const category = newCategorySchema.parse(input);
      assertValid(
        categoryListProblem([
          ...(await getCategories()),
          { ...category, id: crypto.randomUUID() },
        ]),
      );
      const row = unwrap(
        await client
          .from('categories')
          .insert(categoryToRow(category, await householdId()))
          .select()
          .single(),
      );
      return categoryFromRow(row);
    },

    async updateCategory(id, input) {
      const patch = categoryPatchSchema.parse(input);
      const list = await getCategories();
      assertValid(
        categoryListProblem(
          list.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        ),
      );
      const row = unwrap(
        await client
          .from('categories')
          .update(categoryPatchToRow(patch))
          .eq('id', id)
          .select()
          .single(),
      );
      return categoryFromRow(row);
    },

    // The foreign keys refuse to delete a used category (409).
    async deleteCategory(id) {
      unwrap(
        await client
          .from('categories')
          .delete()
          .eq('id', id)
          .select('id')
          .single(),
        DELETE_USED_CATEGORY,
      );
    },

    getTransactions: (month, signal) =>
      getRange(toMonthDate(month), toMonthDate(addMonths(month, 1)), signal),

    getYearTransactions: (year, signal) =>
      getRange(`${year}-01-01`, `${Number(year) + 1}-01-01`, signal),

    async createTransaction(input) {
      const transaction = newTransactionSchema.parse(input);
      await assertLeaf(transaction.categoryId);
      const row = unwrap(
        await client
          .from('transactions')
          .insert({
            ...transactionToRow(transaction),
            household_id: await householdId(),
          })
          .select()
          .single(),
      );
      return transactionFromRow(row);
    },

    async updateTransaction(id, input) {
      const transaction = newTransactionSchema.parse(input);
      await assertLeaf(transaction.categoryId);
      const row = unwrap(
        await client
          .from('transactions')
          .update(transactionToRow(transaction))
          .eq('id', id)
          .select()
          .single(),
      );
      return transactionFromRow(row);
    },

    async deleteTransaction(id) {
      unwrap(
        await client
          .from('transactions')
          .delete()
          .eq('id', id)
          .select('id')
          .single(),
      );
    },

    getPlan,

    async setPlanEntry(entry) {
      await assertLeaf(entry.categoryId);
      const row = unwrap(
        await client
          .from('budget_plan_entries')
          .upsert(planEntryToRow(entry, await householdId()), {
            onConflict: 'household_id,month,category_id',
          })
          .select()
          .single(),
      );
      return planEntryFromRow(row);
    },

    // Not atomic, so write first and delete after: a failure half-way leaves
    // extra entries (repeating the copy fixes it), never an emptied plan.
    async copyPlan(month, fromMonth) {
      const source = await getPlan(fromMonth);
      const copied = source.map((entry) => ({ ...entry, month }));
      const sourceIds = new Set(source.map((entry) => entry.categoryId));
      const stale = (await getPlan(month))
        .map((entry) => entry.categoryId)
        .filter((id) => !sourceIds.has(id));

      if (copied.length > 0) {
        const household = await householdId();
        unwrap(
          await client
            .from('budget_plan_entries')
            .upsert(
              copied.map((entry) => planEntryToRow(entry, household)),
              { onConflict: 'household_id,month,category_id' },
            )
            .select(),
        );
      }
      if (stale.length > 0) {
        unwrap(
          await client
            .from('budget_plan_entries')
            .delete()
            .eq('month', toMonthDate(month))
            .in('category_id', stale)
            .select(),
        );
      }
      return copied;
    },
  };
}
