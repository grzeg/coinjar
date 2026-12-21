import { createTestApi } from '@coinjar/budget-data-access/testing';
import { lightTheme } from '@coinjar/shared-ui';
import { formatAmount } from '@coinjar/shared-util';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { YearlyPage } from './YearlyPage';

// jsdom has no layout, so the real chart renders nothing (it measures its
// container). The stand-in exposes the props this page is responsible for.
vi.mock('@mui/x-charts/BarChart', () => ({
  BarChart: ({ series }: { series: { label: string; data: number[] }[] }) => (
    <div>
      {series.map(({ label, data }) => (
        <span key={label} data-testid={`series-${label}`}>
          {data.join(',')}
        </span>
      ))}
    </div>
  ),
}));

let api: ReturnType<typeof createTestApi>;

const normalise = (value: string) => value.replace(/\s/g, ' ');
const money = (grosze: number) => normalise(formatAmount(grosze));
const categoryId = (name: string) => {
  const found = api.db.state.categories.find((c) => c.name === name);
  if (!found) throw new Error(`seed changed: ${name}`);
  return found.id;
};
const rowOf = (table: HTMLElement, name: string) =>
  within(table).getByRole('rowheader', { name }).closest('tr');
const sumOf = (name: string, year = '2026') =>
  api.db.state.transactions
    .filter((t) => t.categoryId === categoryId(name) && t.date.startsWith(year))
    .reduce((sum, t) => sum + t.amount, 0);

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

function renderPage(path = '/year/2026') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/year/:year" element={<YearlyPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

async function renderLoaded(path?: string) {
  renderPage(path);
  return screen.findByRole('table', {
    name: 'Podsumowanie roczne według kategorii',
  });
}

describe('YearlyPage', () => {
  it('has twelve month columns, a total and an average', async () => {
    const table = await renderLoaded();

    const headers = [...table.querySelectorAll('thead th')].map((th) =>
      normalise(th.textContent ?? ''),
    );
    expect(headers).toEqual([
      'Kategoria',
      'sty',
      'lut',
      'mar',
      'kwi',
      'maj',
      'cze',
      'lip',
      'sie',
      'wrz',
      'paź',
      'lis',
      'gru',
      'Razem',
      'Średnio / mies.',
    ]);
  });

  it('draws income and expenses per month in a chart above the table', async () => {
    await renderLoaded();

    expect(
      await screen.findByRole('img', {
        name: 'Przychody i wydatki w kolejnych miesiącach',
      }),
    ).toBeInTheDocument();
    // Twelve months of grosze per series, the same numbers the table shows.
    const incomeMonths = screen.getByTestId('series-Przychody').textContent;
    expect(incomeMonths?.split(',')).toHaveLength(12);
    expect(
      incomeMonths?.split(',').reduce((sum, value) => sum + Number(value), 0),
    ).toBe(sumOf('Wynagrodzenie'));
  });

  it('shows income, expenses and the balance separately', async () => {
    const table = await renderLoaded();

    for (const name of [
      'Przychody',
      'Wydatki',
      'Razem przychody',
      'Razem wydatki',
      'Saldo',
    ]) {
      expect(
        within(table).getByRole('rowheader', { name }),
      ).toBeInTheDocument();
    }
    const income = sumOf('Wynagrodzenie');
    expect(rowOf(table, 'Razem przychody')).toHaveTextContent(money(income));
    const spent = api.db.state.transactions
      .filter(
        (t) =>
          t.categoryId !== categoryId('Wynagrodzenie') &&
          t.date.startsWith('2026'),
      )
      .reduce((sum, t) => sum + t.amount, 0);
    expect(rowOf(table, 'Razem wydatki')).toHaveTextContent(money(spent));
    expect(normalise(rowOf(table, 'Saldo')?.textContent ?? '')).toContain(
      money(income - spent),
    );
  });

  it('puts every amount in the column of its month', async () => {
    const table = await renderLoaded();
    const salaries = api.db.state.transactions.filter(
      (t) =>
        t.categoryId === categoryId('Wynagrodzenie') &&
        t.date.startsWith('2026'),
    );

    const cells = [
      ...(rowOf(table, 'Wynagrodzenie')?.querySelectorAll('td') ?? []),
    ];
    for (const salary of salaries) {
      const month = Number(salary.date.slice(5, 7));
      expect(normalise(cells[month - 1]?.textContent ?? '')).toBe(
        money(salary.amount),
      );
    }
    // Months without transactions stay empty.
    expect(cells[0]).toHaveTextContent('');
  });

  it('averages over the months that have passed in the current year', async () => {
    const table = await renderLoaded();

    expect(
      screen.getByText('Średnia miesięczna jest liczona z 9 miesięcy.'),
    ).toBeInTheDocument();
    expect(rowOf(table, 'Wynagrodzenie')).toHaveTextContent(
      money(Math.round(sumOf('Wynagrodzenie') / 9)),
    );
  });

  it('averages over twelve months for a finished year', async () => {
    vi.setSystemTime(new Date(2027, 1, 1, 12));
    const table = await renderLoaded();

    expect(
      screen.getByText('Średnia miesięczna jest liczona z 12 miesięcy.'),
    ).toBeInTheDocument();
    expect(rowOf(table, 'Wynagrodzenie')).toHaveTextContent(
      money(Math.round(sumOf('Wynagrodzenie') / 12)),
    );
  });

  it('expands a category to its subcategories and collapses it again', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    expect(
      within(table).queryByRole('rowheader', { name: 'Jedzenie dom' }),
    ).not.toBeInTheDocument();

    await user.click(
      within(table).getByRole('button', { name: 'Rozwiń Jedzenie' }),
    );
    expect(
      within(table).getByRole('rowheader', { name: 'Jedzenie dom' }),
    ).toBeInTheDocument();
    expect(rowOf(table, 'Jedzenie dom')).toHaveTextContent(
      money(sumOf('Jedzenie dom')),
    );

    await user.click(
      within(table).getByRole('button', { name: 'Zwiń Jedzenie' }),
    );
    expect(
      within(table).queryByRole('rowheader', { name: 'Jedzenie dom' }),
    ).not.toBeInTheDocument();
  });

  it('marks a month in the red when expenses are higher than income', async () => {
    api.db.state.transactions.push({
      id: '00000000-0000-4000-8000-0000000fffff',
      date: '2026-01-05',
      amount: 3000000,
      categoryId: categoryId('Jedzenie dom'),
    });
    const table = await renderLoaded();

    const january = rowOf(table, 'Saldo')?.querySelector('td');
    expect(normalise(january?.textContent ?? '')).toBe('-30 000,00');
    expect(january).toHaveStyle({ color: lightTheme.palette.error.main });
  });

  it('links each month to its dashboard', async () => {
    await renderLoaded();

    expect(
      screen.getByRole('link', { name: 'Pulpit: wrz 2026' }),
    ).toHaveAttribute('href', '/month/2026-09');
  });

  it('switches to another year, with an empty state when it has no data', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.click(screen.getByRole('button', { name: 'Następny rok' }));

    expect(
      await screen.findByText('Brak danych w tym roku'),
    ).toBeInTheDocument();
    expect(screen.getByText('2027')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Przejdź do transakcji' }),
    ).toHaveAttribute('href', '/month/2027-01/transactions');
  });

  it('shows a skeleton while loading', async () => {
    renderPage();

    expect(
      screen.getByLabelText('Podsumowanie roczne według kategorii'),
    ).toHaveAttribute('aria-busy', 'true');
    await screen.findByRole('table', {
      name: 'Podsumowanie roczne według kategorii',
    });
  });

  it('offers a retry when loading fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.get('*/api/transactions', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się wczytać podsumowania rocznego.',
    );
    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('table', {
        name: 'Podsumowanie roczne według kategorii',
      }),
    ).toBeInTheDocument();
  });

  it('draws no chart for a year without data', async () => {
    renderPage('/year/2030');

    await screen.findByText('Brak danych w tym roku');

    expect(
      screen.queryByRole('img', { name: /Przychody i wydatki/ }),
    ).toBeNull();
  });

  it('rejects an invalid year in the URL', () => {
    renderPage('/year/20x6');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nieprawidłowy rok w adresie.',
    );
  });
});
