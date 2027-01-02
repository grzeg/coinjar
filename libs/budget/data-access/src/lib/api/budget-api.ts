// The data source behind the query hooks: the REST API (mocked by MSW) by
// default, Supabase after `connectSupabase`. Both keep one contract
// (CLAUDE.md section 14.1), so features cannot tell them apart.
import * as categories from '../categories/categories-api';
import * as plan from '../plan/plan-api';
import * as transactions from '../transactions/transactions-api';
import type { SupabaseConfig } from '../supabase/client';

export type BudgetApi = typeof categories & typeof plan & typeof transactions;

let current: BudgetApi = { ...categories, ...plan, ...transactions };

export const budgetApi = (): BudgetApi => current;

/** Call once before the first render. Loads supabase-js only when used. */
export async function connectSupabase(config: SupabaseConfig): Promise<void> {
  const [{ createSupabaseClient }, { createSupabaseApi }] = await Promise.all([
    import('../supabase/client'),
    import('../supabase/supabase-api'),
  ]);
  current = createSupabaseApi(createSupabaseClient(config));
}
