import {
  budgetPlanEntrySchema,
  type BudgetPlanEntry,
} from '@coinjar/shared-domain';
import { z } from 'zod';
import { request } from '../http/http-client';

const planSchema = z.array(budgetPlanEntrySchema);

export function getPlan(
  month: string,
  signal?: AbortSignal,
): Promise<BudgetPlanEntry[]> {
  return request(`/plan/${month}`, planSchema, { signal });
}

/** Upserts one entry (month + category is the key). */
export function setPlanEntry(entry: BudgetPlanEntry): Promise<BudgetPlanEntry> {
  return request(
    `/plan/${entry.month}/${entry.categoryId}`,
    budgetPlanEntrySchema,
    { method: 'PUT', body: { planned: entry.planned } },
  );
}

/** Copies the whole plan of `fromMonth` into `month`, replacing it. */
export function copyPlan(
  month: string,
  fromMonth: string,
): Promise<BudgetPlanEntry[]> {
  return request(`/plan/${month}/copy-from/${fromMonth}`, planSchema, {
    method: 'POST',
  });
}
