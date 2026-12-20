import { createTestApi } from '@coinjar/budget-data-access/testing';
import { lightTheme } from '@coinjar/shared-ui';
import { formatAmount } from '@coinjar/shared-util';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { DailyGridPage } from './DailyGridPage';

let api: ReturnType<typeof createTestApi>;

const normalise = (value: string) => value.replace(/\s/g, ' ');
const categoryId = (name: string) => {
  const found = api.db.state.categories.find((c) => c.name === name);
  if (!found) throw new Error(`seed changed: ${name}`);
  return found.id;
};
const cell = (table: HTMLElement, name: string, day: number) => {
  const element = table.querySelector<HTMLElement>(
    `[data-cell="${categoryId(name)}|${String(day)}"]`,
  );
  if (!element) throw new Error(`no cell ${name} day ${String(day)}`);
  return element;
};

// The full seed makes a huge grid and slow role queries: keep a few categories.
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
  // Known, fixed content for the cells these tests look at.
  const kawa = categoryId('Kawa');
  api.db.state.transactions = api.db.state.transactions.filter(
    (t) => t.categoryId !== kawa,
  );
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

function renderPage(path = '/month/2026-09/grid') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/month/:month/grid" element={<DailyGridPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

async function renderLoaded(path?: string) {
  renderPage(path);
  return screen.findByRole('grid', {
    name: 'Wydatki i przychody dzień po dniu',
  });
}

describe('DailyGridPage', () => {
  it('lays out days with weekday names, category rows and totals', async () => {
    const table = await renderLoaded();

    const headers = [...table.querySelectorAll('thead th')].map((th) =>
      normalise(th.textContent ?? ''),
    );
    expect(headers).toHaveLength(2 + 30);
    expect(headers.slice(0, 2)).toEqual(['Kategoria', 'Razem']);
    // 1 September 2026 is a Tuesday, the 26th a Saturday.
    expect(headers[2]).toContain('wt.');
    expect(headers[27]).toContain('sob.');
    for (const name of [
      'Wydatki',
      'Przychody',
      'Razem wydatki',
      'Razem przychody',
      'Saldo',
      'Jedzenie',
      'Kawa',
    ]) {
      expect(
        within(table).getByRole('rowheader', { name }),
      ).toBeInTheDocument();
    }
  });

  it('shows the amount in the cell of its category and day, and sums it up', async () => {
    const table = await renderLoaded();
    const salary = api.db.state.transactions.find(
      (t) =>
        t.categoryId === categoryId('Wynagrodzenie') &&
        t.date.startsWith('2026-09'),
    );
    if (!salary) throw new Error('seed changed');

    expect(cell(table, 'Wynagrodzenie', 10)).toHaveTextContent(
      normalise(formatAmount(salary.amount)),
    );
    const totalIncome = within(table)
      .getByRole('rowheader', { name: 'Razem przychody' })
      .closest('tr');
    expect(totalIncome).toHaveTextContent(
      normalise(formatAmount(salary.amount)),
    );
    // Balance = income − expenses.
    const spent = api.db.state.transactions
      .filter(
        (t) =>
          t.date.startsWith('2026-09') &&
          t.categoryId !== categoryId('Wynagrodzenie'),
      )
      .reduce((sum, t) => sum + t.amount, 0);
    const balance = within(table)
      .getByRole('rowheader', { name: 'Saldo' })
      .closest('tr');
    expect(normalise(balance?.textContent ?? '')).toContain(
      normalise(formatAmount(salary.amount - spent)),
    );
  });

  it('describes every cell for assistive technology', async () => {
    const table = await renderLoaded();

    expect(cell(table, 'Wynagrodzenie', 10)).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/^Wynagrodzenie, 10 września 2026: \d/),
    );
    expect(cell(table, 'Kawa', 5)).toHaveAttribute(
      'aria-label',
      'Jedzenie › Kawa, 5 września 2026: brak',
    );
  });

  it('opens the transactions of a cell', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(cell(table, 'Wynagrodzenie', 10));

    const dialog = await screen.findByRole('dialog', {
      name: 'Wynagrodzenie, 10 września 2026',
    });
    expect(within(dialog).getByText('Wypłata')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Zamknij' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds a transaction to an empty cell and shows it in the grid at once', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    expect(cell(table, 'Kawa', 5)).toHaveTextContent('');

    await user.click(cell(table, 'Kawa', 5));
    const dialog = await screen.findByRole('dialog', {
      name: 'Jedzenie › Kawa, 5 września 2026',
    });
    expect(
      within(dialog).getByText('Brak transakcji tego dnia w tej kategorii.'),
    ).toBeInTheDocument();
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Kwota' }),
      '7,50',
    );
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Notatka' }),
      'Espresso',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

    expect(await within(dialog).findByText('Espresso')).toBeInTheDocument();
    await waitFor(() =>
      expect(cell(table, 'Kawa', 5)).toHaveTextContent('7,50'),
    );
    expect(within(dialog).getByRole('textbox', { name: 'Kwota' })).toHaveValue(
      '',
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole('textbox', { name: 'Kwota' }),
      ).toHaveFocus(),
    );
    // Parent row and the type total follow.
    // The modal dialog hides the grid from the accessibility tree, hence `hidden`.
    const parent = within(table)
      .getByRole('rowheader', { name: 'Jedzenie', hidden: true })
      .closest('tr');
    expect(parent?.querySelector('[data-cell]')).toBeNull();
    // The parent shows the sum of its subcategories for that day.
    const childIds = api.db.state.categories
      .filter((c) => c.parentId === categoryId('Jedzenie'))
      .map((c) => c.id);
    const sameDay = api.db.state.transactions
      .filter((t) => childIds.includes(t.categoryId) && t.date === '2026-09-05')
      .reduce((sum, t) => sum + t.amount, 0);
    expect(normalise(parent?.textContent ?? '')).toContain(
      normalise(formatAmount(sameDay)),
    );
  });

  it('validates the amount in the dialog', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(cell(table, 'Kawa', 5));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

    expect(await within(dialog).findByText('Podaj kwotę')).toBeInTheDocument();
  });

  it('removes a transaction from the dialog and empties the cell', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(cell(table, 'Wynagrodzenie', 10));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Usuń: Wypłata' }),
    );

    await waitFor(() =>
      expect(within(dialog).queryByText('Wypłata')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(cell(table, 'Wynagrodzenie', 10)).toHaveTextContent(''),
    );
  });

  it('rolls an added transaction back and says so when the API fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.post('*/api/transactions', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const table = await renderLoaded();

    await user.click(cell(table, 'Kawa', 5));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Kwota' }),
      '3',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Wpis został wycofany.',
    );
    await waitFor(() => expect(cell(table, 'Kawa', 5)).toHaveTextContent(''));
  });

  it('is one tab stop and moves between cells with the arrow keys', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    const stops = table.querySelectorAll('[data-cell][tabindex="0"]');
    expect(stops).toHaveLength(1);

    (stops[0] as HTMLElement).focus();
    // First leaf row of the first section is Jedzenie › Jedzenie dom, day 1.
    expect(cell(table, 'Jedzenie dom', 1)).toHaveFocus();

    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(cell(table, 'Jedzenie dom', 3)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(cell(table, 'Jedzenie na mieście', 3)).toHaveFocus();
    await user.keyboard('{End}');
    expect(cell(table, 'Jedzenie na mieście', 30)).toHaveFocus();
    await user.keyboard('{Home}{ArrowUp}{ArrowUp}');
    // Clamped at the first row.
    expect(cell(table, 'Jedzenie dom', 1)).toHaveFocus();
    expect(table.querySelectorAll('[data-cell][tabindex="0"]')).toHaveLength(1);
  });

  it('opens the focused cell with Enter', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    cell(table, 'Jedzenie dom', 1).focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(
      await screen.findByRole('dialog', {
        name: 'Jedzenie › Słodycze, 1 września 2026',
      }),
    ).toBeInTheDocument();
  });

  it('has the right number of days in February of a leap year', async () => {
    const table = await renderLoaded('/month/2028-02/grid');

    expect(table.querySelectorAll('thead th')).toHaveLength(2 + 29);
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
      'Nie udało się wczytać siatki.',
    );
    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('grid', {
        name: 'Wydatki i przychody dzień po dniu',
      }),
    ).toBeInTheDocument();
  });

  it('sends you to categories when there are none', async () => {
    api.db.state.categories = [];
    api.db.state.transactions = [];
    renderPage();

    expect(
      await screen.findByText('Nie masz jeszcze kategorii'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Przejdź do kategorii' }),
    ).toHaveAttribute('href', '/categories');
  });

  it('rejects an invalid month in the URL', () => {
    renderPage('/month/abc/grid');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nieprawidłowy miesiąc w adresie.',
    );
  });
});
