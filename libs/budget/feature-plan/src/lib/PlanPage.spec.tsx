import { createTestApi } from '@coinjar/budget-data-access/testing';
import { lightTheme } from '@coinjar/shared-ui';
import { formatPLN } from '@coinjar/shared-util';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PlanPage } from './PlanPage';

let api: ReturnType<typeof createTestApi>;

const money = (grosze: number) => formatPLN(grosze).replace(/\s/g, ' ');
const field = (name: string) =>
  screen.getByRole('textbox', { name: `Plan: ${name}` });
const card = (name: string) => within(screen.getByRole('region', { name }));
const plannedOf = (month: string, name: string) => {
  const category = api.db.state.categories.find((c) => c.name === name);
  return api.db.state.plan.find(
    (p) => p.month === month && p.categoryId === category?.id,
  )?.planned;
};

// The full seed makes a huge table and slow role queries: keep a few categories.
function trimSeed(db: ReturnType<typeof createTestApi>['db']) {
  const tops = db.state.categories.filter(
    (c) =>
      c.parentId === null &&
      ['Jedzenie', 'Ubranie', 'Wynagrodzenie'].includes(c.name),
  );
  const kept = new Set(
    db.state.categories
      .filter((c) => tops.some((t) => t.id === c.id || t.id === c.parentId))
      .map((c) => c.id),
  );
  db.state.categories = db.state.categories.filter((c) => kept.has(c.id));
  db.state.transactions = db.state.transactions.filter((t) =>
    kept.has(t.categoryId),
  );
  db.state.plan = db.state.plan.filter((p) => kept.has(p.categoryId));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 8, 24, 12));
  api = createTestApi();
  trimSeed(api.db);
  api.server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  api.server.close();
  vi.useRealTimers();
});

function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider theme={lightTheme}>{children}</ThemeProvider>
    </QueryClientProvider>
  );
}

function renderPage(path = '/month/2026-09/plan') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/month/:month/plan" element={<PlanPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

async function renderLoaded(path?: string) {
  renderPage(path);
  return screen.findByRole('table', { name: 'Plan według kategorii' });
}

describe('PlanPage', () => {
  it('shows the planned amounts, what was realised and the left-to-allocate figure', async () => {
    const table = await renderLoaded();

    expect(field('Jedzenie dom')).toHaveValue('1800,00');
    expect(field('Kawa')).toHaveValue('80,00');
    expect(within(table).getByText('Jedzenie')).toBeInTheDocument();
    // 1800 + 400 + 80 planned expenses, 18 500 planned income.
    expect(
      card('Planowane wydatki').getByText(money(228000)),
    ).toBeInTheDocument();
    expect(
      card('Do rozdysponowania').getByText(money(1850000 - 228000)),
    ).toBeInTheDocument();
  });

  it('saves an edited amount (comma accepted) when the field loses focus', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.clear(field('Jedzenie dom'));
    await user.type(field('Jedzenie dom'), '2000,50');
    await user.tab();

    await waitFor(() =>
      expect(plannedOf('2026-09', 'Jedzenie dom')).toBe(200050),
    );
    await waitFor(() =>
      expect(
        card('Planowane wydatki').getByText(money(248050)),
      ).toBeInTheDocument(),
    );
    // The field was re-initialised from the stored value.
    expect(field('Jedzenie dom')).toHaveValue('2000,50');
  });

  it('saves on Enter and treats an empty field as nothing planned', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.clear(field('Kawa'));
    await user.type(field('Kawa'), '{Enter}');

    await waitFor(() => expect(plannedOf('2026-09', 'Kawa')).toBe(0));
  });

  it('rejects an invalid amount with a message and saves nothing', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.clear(field('Kawa'));
    await user.type(field('Kawa'), 'abc');
    await user.tab();

    expect(
      await screen.findByText('Podaj kwotę od zera, np. 120,50'),
    ).toBeInTheDocument();
    expect(plannedOf('2026-09', 'Kawa')).toBe(8000);
  });

  it('plans income on its own tab', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.click(screen.getByRole('tab', { name: 'Przychody' }));

    expect(field('Wynagrodzenie')).toHaveValue('18500,00');
    expect(
      screen.queryByRole('textbox', { name: 'Plan: Kawa' }),
    ).not.toBeInTheDocument();
  });

  it('reports a failed save', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.put('*/api/plan/:month/:categoryId', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    await renderLoaded();

    await user.clear(field('Kawa'));
    await user.type(field('Kawa'), '99');
    await user.tab();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się zapisać planu.',
    );
  });

  it('copies the previous month into an empty month without asking', async () => {
    const user = userEvent.setup();
    await renderLoaded('/month/2026-10/plan');
    expect(field('Kawa')).toHaveValue('0,00');

    await user.click(
      screen.getByRole('button', { name: 'Kopiuj plan z: wrzesień 2026' }),
    );

    expect(
      await screen.findByText('Skopiowano plan z: wrzesień 2026.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(field('Kawa')).toHaveValue('80,00'));
    expect(plannedOf('2026-10', 'Jedzenie dom')).toBe(180000);
  });

  it('asks before replacing an existing plan, and replaces it on confirmation', async () => {
    const user = userEvent.setup();
    const kawa = api.db.state.categories.find((c) => c.name === 'Kawa');
    const augustKawa = api.db.state.plan.find(
      (p) => p.month === '2026-08' && p.categoryId === kawa?.id,
    );
    if (!augustKawa) throw new Error('seed changed');
    augustKawa.planned = 9999;
    await renderLoaded();

    await user.click(
      screen.getByRole('button', { name: 'Kopiuj plan z: sierpień 2026' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Zastąpić plan planem z: sierpień 2026?',
    });
    expect(plannedOf('2026-09', 'Kawa')).toBe(8000);
    await user.click(
      within(dialog).getByRole('button', { name: 'Zastąp plan' }),
    );

    await waitFor(() => expect(field('Kawa')).toHaveValue('99,99'));
  });

  it('does not offer copying an empty plan, which would wipe the current one', async () => {
    await renderLoaded('/month/2026-05/plan');

    expect(
      screen.getByRole('button', { name: 'Kopiuj plan z: kwiecień 2026' }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        'Plan z miesiąca kwiecień 2026 jest pusty, więc nie ma czego kopiować.',
      ),
    ).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.get('*/api/plan/:month', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się wczytać planu.',
    );
    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('table', { name: 'Plan według kategorii' }),
    ).toBeInTheDocument();
  });

  it('sends you to categories when there is nothing to plan', async () => {
    api.db.state.categories = [];
    api.db.state.transactions = [];
    api.db.state.plan = [];
    renderPage();

    expect(
      await screen.findByText('Nie masz jeszcze kategorii do zaplanowania'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Przejdź do kategorii' }),
    ).toHaveAttribute('href', '/categories');
  });

  it('rejects an invalid month in the URL', () => {
    renderPage('/month/abc/plan');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nieprawidłowy miesiąc w adresie.',
    );
  });
});
