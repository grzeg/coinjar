import { createTestApi } from '@coinjar/budget-data-access/testing';
import { lightTheme } from '@coinjar/shared-ui';
import { formatPLN } from '@coinjar/shared-util';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { DashboardPage } from './DashboardPage';

let api: ReturnType<typeof createTestApi>;

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const money = (grosze: number) => formatPLN(grosze).replace(/\s/g, ' ');

/** The reference month from CLAUDE.md section 6 (September 2026, today = 24 Sept). */
function loadReferenceFixture(db: ReturnType<typeof createTestApi>['db']) {
  db.state.categories = [
    {
      id: id(1),
      name: 'Wynagrodzenie',
      type: 'income',
      parentId: null,
      order: 0,
      archived: false,
    },
    {
      id: id(2),
      name: 'Jedzenie',
      type: 'expense',
      parentId: null,
      order: 1,
      archived: false,
    },
    {
      id: id(3),
      name: 'Jedzenie dom',
      type: 'expense',
      parentId: id(2),
      order: 0,
      archived: false,
    },
  ];
  db.state.plan = [
    { month: '2026-09', categoryId: id(1), planned: 2010000 },
    { month: '2026-09', categoryId: id(3), planned: 845000 },
  ];
  db.state.transactions = [
    { id: id(10), date: '2026-09-10', amount: 2058926, categoryId: id(1) },
    { id: id(11), date: '2026-09-15', amount: 735244, categoryId: id(3) },
  ];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 8, 24, 12));
  api = createTestApi();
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

function renderPage(path = '/month/2026-09') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/month/:month" element={<DashboardPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

const card = (name: string) => within(screen.getByRole('region', { name }));

describe('DashboardPage', () => {
  it('shows the KPIs of the reference month from CLAUDE.md section 6', async () => {
    loadReferenceFixture(api.db);
    renderPage();

    await screen.findByRole('region', { name: 'Przychody' });
    expect(card('Przychody').getByText(money(2058926))).toBeInTheDocument();
    expect(
      card('Przychody').getByText(`z planowanych ${money(2010000)}`),
    ).toBeInTheDocument();
    expect(card('Wydatki').getByText(money(735244))).toBeInTheDocument();
    expect(
      card('Jeszcze do wydania').getByText(money(1323682)),
    ).toBeInTheDocument();
    expect(
      card('Jeszcze do wydania').getByText('Dni do końca miesiąca: 7'),
    ).toBeInTheDocument();
    expect(
      card('Średnio dziennie').getByText(money(189097)),
    ).toBeInTheDocument();
    expect(
      card('Do rozdysponowania').getByText(money(1165000)),
    ).toBeInTheDocument();
    expect(card('Wydano z przychodów').getByText('36%')).toBeInTheDocument();
    expect(
      card('Wydano z przychodów').getByText('Miesiąc minął w 80%'),
    ).toBeInTheDocument();
  });

  it('lists the realisation of each category and reveals subcategories on demand', async () => {
    const user = userEvent.setup();
    loadReferenceFixture(api.db);
    renderPage();

    const expenses = within(
      await screen.findByRole('region', { name: 'Wydatki według kategorii' }),
    );
    expect(expenses.getByText('87%')).toBeInTheDocument();
    expect(expenses.queryByText('Jedzenie dom')).not.toBeInTheDocument();

    await user.click(
      expenses.getByRole('button', { name: 'Pokaż podkategorie Jedzenie' }),
    );
    expect(await expenses.findByText('Jedzenie dom')).toBeInTheDocument();

    const income = within(
      screen.getByRole('region', { name: 'Przychody według kategorii' }),
    );
    expect(income.getByText('102%')).toBeInTheDocument();
  });

  it('marks overspending with a negative difference instead of hiding it', async () => {
    loadReferenceFixture(api.db);
    api.db.state.transactions.push({
      id: id(12),
      date: '2026-09-20',
      amount: 200000,
      categoryId: id(3),
    });
    renderPage();

    const expenses = within(
      await screen.findByRole('region', { name: 'Wydatki według kategorii' }),
    );
    // 735 244 + 200 000 = 935 244 of 845 000 planned: 111%, 900,00 zł over.
    expect(expenses.getByText('111%')).toBeInTheDocument();
    expect(expenses.getByText(money(-90244))).toBeInTheDocument();
  });

  it('shows a skeleton while loading', async () => {
    loadReferenceFixture(api.db);
    renderPage();

    expect(screen.getByLabelText('Podsumowanie miesiąca')).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await screen.findByRole('region', { name: 'Przychody' });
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
      'Nie udało się wczytać podsumowania miesiąca.',
    );
    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('region', { name: 'Przychody' }),
    ).toBeInTheDocument();
  });

  it('invites to plan or add transactions when the month is empty', async () => {
    renderPage('/month/2026-05');

    expect(
      await screen.findByText('Ten miesiąc jest jeszcze pusty'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Zaplanuj budżet' }),
    ).toHaveAttribute('href', '/month/2026-05/plan');
    expect(
      screen.getByRole('link', { name: 'Dodaj transakcje' }),
    ).toHaveAttribute('href', '/month/2026-05/transactions');
  });

  it('rejects an invalid month in the URL', () => {
    renderPage('/month/abc');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nieprawidłowy miesiąc w adresie.',
    );
  });
});
