import {
  categoryListSchema,
  categoryPatchSchema,
  monthKeySchema,
  newCategorySchema,
  newTransactionSchema,
  getLeafCategories,
  type Category,
} from '@coinjar/shared-domain';
import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { z } from 'zod';
import type { MockDb } from './mock-db';

export interface HandlerOptions {
  /** Response delay in ms. Tests pass 0. */
  delayMs: () => number;
  /** 0–1 chance that a request fails with 500 (`VITE_API_CHAOS`). */
  failureRate: number;
  random: () => number;
}

type Resolver = Parameters<typeof http.get>[1];

const error = (status: number, message: string) =>
  HttpResponse.json({ message }, { status });

const plannedBodySchema = z.object({ planned: z.int().nonnegative() });

export function createHandlers(db: MockDb, options: HandlerOptions) {
  const { state } = db;

  // Every route goes through here: artificial latency and optional chaos.
  const route =
    (resolver: Resolver): Resolver =>
    async (info) => {
      await delay(options.delayMs());
      if (options.random() < options.failureRate) {
        return error(500, 'Losowy błąd serwera (tryb chaos)');
      }
      return resolver(info);
    };

  const categoryError = (list: Category[]) => {
    const result = categoryListSchema.safeParse(list);
    return result.success
      ? null
      : (result.error.issues[0]?.message ?? 'Invalid');
  };

  /** Transactions and plan entries need an existing, active leaf category. */
  const leafProblem = (categoryId: string): string | null => {
    const category = state.categories.find((c) => c.id === categoryId);
    if (!category) return 'Kategoria nie istnieje';
    if (category.archived) return 'Kategoria jest zarchiwizowana';
    const isLeaf = getLeafCategories(state.categories).some(
      (c) => c.id === categoryId,
    );
    return isLeaf ? null : 'Wybierz podkategorię, nie kategorię nadrzędną';
  };

  return [
    http.get(
      '*/api/categories',
      route(() => HttpResponse.json(state.categories)),
    ),

    http.post(
      '*/api/categories',
      route(async ({ request }) => {
        const body = newCategorySchema.safeParse(await request.json());
        if (!body.success) return error(422, z.prettifyError(body.error));
        const category: Category = { ...body.data, id: crypto.randomUUID() };
        const problem = categoryError([...state.categories, category]);
        if (problem) return error(422, problem);
        state.categories.push(category);
        db.save();
        return HttpResponse.json(category, { status: 201 });
      }),
    ),

    http.patch(
      '*/api/categories/:id',
      route(async ({ request, params }) => {
        const category = state.categories.find((c) => c.id === params['id']);
        if (!category) return error(404, 'Nie znaleziono kategorii');
        const patch = categoryPatchSchema.safeParse(await request.json());
        if (!patch.success) return error(422, z.prettifyError(patch.error));
        const updated = { ...category, ...patch.data };
        const problem = categoryError(
          state.categories.map((c) => (c.id === category.id ? updated : c)),
        );
        if (problem) return error(422, problem);
        Object.assign(category, updated);
        db.save();
        return HttpResponse.json(category);
      }),
    ),

    // A used category is never deleted, only archived (CLAUDE.md section 6).
    http.delete(
      '*/api/categories/:id',
      route(({ params }) => {
        const id = params['id'];
        if (!state.categories.some((c) => c.id === id)) {
          return error(404, 'Nie znaleziono kategorii');
        }
        const used =
          state.categories.some((c) => c.parentId === id) ||
          state.transactions.some((t) => t.categoryId === id) ||
          state.plan.some((p) => p.categoryId === id);
        if (used) {
          return error(
            409,
            'Kategoria jest używana: zarchiwizuj ją zamiast usuwać',
          );
        }
        state.categories = state.categories.filter((c) => c.id !== id);
        db.save();
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    http.get(
      '*/api/transactions',
      route(({ request }) => {
        // Either one month ('YYYY-MM') or a whole year ('YYYY').
        const params = new URL(request.url).searchParams;
        const year = /^\d{4}$/.exec(params.get('year') ?? '')?.[0];
        if (year) {
          return HttpResponse.json(
            state.transactions.filter((t) => t.date.startsWith(`${year}-`)),
          );
        }
        const month = monthKeySchema.safeParse(params.get('month'));
        if (!month.success)
          return error(422, 'Brakuje miesiąca (RRRR-MM) albo roku (RRRR)');
        return HttpResponse.json(
          state.transactions.filter((t) => t.date.startsWith(month.data)),
        );
      }),
    ),

    http.post(
      '*/api/transactions',
      route(async ({ request }) => {
        const body = newTransactionSchema.safeParse(await request.json());
        if (!body.success) return error(422, z.prettifyError(body.error));
        const problem = leafProblem(body.data.categoryId);
        if (problem) return error(422, problem);
        const transaction = { ...body.data, id: crypto.randomUUID() };
        state.transactions.push(transaction);
        db.save();
        return HttpResponse.json(transaction, { status: 201 });
      }),
    ),

    http.put(
      '*/api/transactions/:id',
      route(async ({ request, params }) => {
        const index = state.transactions.findIndex(
          (t) => t.id === params['id'],
        );
        if (index === -1) return error(404, 'Nie znaleziono transakcji');
        const body = newTransactionSchema.safeParse(await request.json());
        if (!body.success) return error(422, z.prettifyError(body.error));
        const problem = leafProblem(body.data.categoryId);
        if (problem) return error(422, problem);
        const transaction = { ...body.data, id: String(params['id']) };
        state.transactions[index] = transaction;
        db.save();
        return HttpResponse.json(transaction);
      }),
    ),

    http.delete(
      '*/api/transactions/:id',
      route(({ params }) => {
        const before = state.transactions.length;
        state.transactions = state.transactions.filter(
          (t) => t.id !== params['id'],
        );
        if (state.transactions.length === before) {
          return error(404, 'Nie znaleziono transakcji');
        }
        db.save();
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    http.get(
      '*/api/plan/:month',
      route(({ params }) => {
        const month = monthKeySchema.safeParse(params['month']);
        if (!month.success) return error(422, 'Nieprawidłowy miesiąc');
        return HttpResponse.json(
          state.plan.filter((p) => p.month === month.data),
        );
      }),
    ),

    http.put(
      '*/api/plan/:month/:categoryId',
      route(async ({ request, params }) => {
        const month = monthKeySchema.safeParse(params['month']);
        const body = plannedBodySchema.safeParse(await request.json());
        if (!month.success || !body.success)
          return error(422, 'Nieprawidłowe dane planu');
        const categoryId = String(params['categoryId']);
        const problem = leafProblem(categoryId);
        if (problem) return error(422, problem);
        const entry = {
          month: month.data,
          categoryId,
          planned: body.data.planned,
        };
        const index = state.plan.findIndex(
          (p) => p.month === entry.month && p.categoryId === categoryId,
        );
        if (index === -1) state.plan.push(entry);
        else state.plan[index] = entry;
        db.save();
        return HttpResponse.json(entry);
      }),
    ),

    http.post(
      '*/api/plan/:month/copy-from/:fromMonth',
      route(({ params }) => {
        const month = monthKeySchema.safeParse(params['month']);
        const fromMonth = monthKeySchema.safeParse(params['fromMonth']);
        if (!month.success || !fromMonth.success)
          return error(422, 'Nieprawidłowy miesiąc');
        const copied = state.plan
          .filter((p) => p.month === fromMonth.data)
          .map((p) => ({ ...p, month: month.data }));
        state.plan = [
          ...state.plan.filter((p) => p.month !== month.data),
          ...copied,
        ];
        db.save();
        return HttpResponse.json(copied);
      }),
    ),
  ];
}
