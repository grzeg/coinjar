import { createTestApi } from '@coinjar/budget-data-access/testing';
import { defaultTransactionFilters, useUiStore } from '@coinjar/budget-state';
import { lightTheme } from '@coinjar/shared-ui';
import { formatPLN } from '@coinjar/shared-util';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { TransactionsPage } from './TransactionsPage';

let api: ReturnType<typeof createTestApi>;

beforeEach(() => {
  // Only Date is faked (the form defaults to "today"): timers stay real.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 8, 24, 12));
  api = createTestApi();
  api.server.listen({ onUnhandledFrame: 'error' });
  useUiStore.setState({
    transactionFilters: defaultTransactionFilters,
    lastCategoryId: null,
  });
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

function renderPage(path = '/month/2026-09/transactions') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/month/:month/transactions"
          element={<TransactionsPage />}
        />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

async function renderLoaded() {
  renderPage();
  return screen.findByRole('table', { name: 'Lista transakcji' });
}

const money = (grosze: number) => formatPLN(grosze).replace(/\s/g, ' ');
const categoryId = (name: string) => {
  const found = api.db.state.categories.find((c) => c.name === name);
  if (!found) throw new Error(`seed changed: ${name}`);
  return found.id;
};
const formRegion = () =>
  screen.getByRole('region', { name: 'Nowa transakcja' });

describe('TransactionsPage', () => {
  it('lists the month newest first, with a summary of what is visible', async () => {
    const table = await renderLoaded();

    expect(within(table).getByText('Wypłata')).toBeInTheDocument();
    const dates = [...table.querySelectorAll('tbody tr td:first-child')].map(
      (c) => c.textContent ?? '',
    );
    expect(dates.length).toBeGreaterThan(5);
    expect(dates.every((d) => d.endsWith('.09.2026'))).toBe(true);
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
    expect(
      screen.getByRole('region', {
        name: 'Podsumowanie widocznych transakcji',
      }),
    ).toHaveTextContent(/Saldo/);
  });

  it('adds a transaction at once and keeps the date and category for the next entry', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    const form = within(formRegion());

    await user.type(form.getByRole('textbox', { name: 'Kwota' }), '12,50');
    await user.click(form.getByRole('combobox', { name: 'Kategoria' }));
    await user.click(
      await screen.findByRole('option', { name: 'Jedzenie › Kawa' }),
    );
    await user.type(form.getByRole('textbox', { name: 'Notatka' }), 'Latte');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    const row = (await within(table).findByText('Latte')).closest('tr');
    expect(row).toHaveTextContent(money(1250));
    expect(row).toHaveTextContent('24.09.2026');
    // Fast entry: amount and note are cleared, date and category stay, amount has focus.
    await waitFor(() =>
      expect(form.getByRole('textbox', { name: 'Kwota' })).toHaveValue(''),
    );
    expect(form.getByLabelText('Data')).toHaveValue('2026-09-24');
    expect(form.getByRole('combobox', { name: 'Kategoria' })).toHaveTextContent(
      'Jedzenie › Kawa',
    );
    await waitFor(() =>
      expect(form.getByRole('textbox', { name: 'Kwota' })).toHaveFocus(),
    );
  });

  it('accepts a dot as the decimal separator', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    const form = within(formRegion());

    await user.type(form.getByRole('textbox', { name: 'Kwota' }), '3.99');
    await user.click(form.getByRole('combobox', { name: 'Kategoria' }));
    await user.click(
      await screen.findByRole('option', { name: 'Jedzenie › Słodycze' }),
    );
    await user.type(form.getByRole('textbox', { name: 'Notatka' }), 'Baton');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      (await within(table).findByText('Baton')).closest('tr'),
    ).toHaveTextContent(money(399));
  });

  it('shows validation messages next to the fields and adds nothing', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    const rowsBefore = table.querySelectorAll('tbody tr').length;

    await user.click(
      within(formRegion()).getByRole('button', { name: 'Dodaj' }),
    );

    expect(await screen.findByText('Podaj kwotę')).toBeInTheDocument();
    expect(screen.getByText('Wybierz kategorię')).toBeInTheDocument();
    expect(table.querySelectorAll('tbody tr')).toHaveLength(rowsBefore);
  });

  it('pre-selects the last used category', async () => {
    useUiStore.setState({ lastCategoryId: categoryId('Kawa') });
    await renderLoaded();

    expect(
      within(formRegion()).getByRole('combobox', { name: 'Kategoria' }),
    ).toHaveTextContent('Jedzenie › Kawa');
  });

  it('rolls an added transaction back and says so when the API fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.post('*/api/transactions', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const table = await renderLoaded();
    const form = within(formRegion());

    await user.type(form.getByRole('textbox', { name: 'Kwota' }), '5');
    await user.click(form.getByRole('combobox', { name: 'Kategoria' }));
    await user.click(
      await screen.findByRole('option', { name: 'Jedzenie › Kawa' }),
    );
    await user.type(
      form.getByRole('textbox', { name: 'Notatka' }),
      'Nie przejdzie',
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się dodać transakcji. Wpis został wycofany.',
    );
    await waitFor(() =>
      expect(
        within(table).queryByText('Nie przejdzie'),
      ).not.toBeInTheDocument(),
    );
  });

  it('filters by type, category and text, and clears the filters', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();
    const all = table.querySelectorAll('tbody tr').length;

    await user.click(screen.getByRole('button', { name: 'Przychody' }));
    expect(table.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(within(table).getByText('Wypłata')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(table.querySelectorAll('tbody tr')).toHaveLength(all);

    await user.type(
      screen.getByRole('searchbox', { name: 'Szukaj' }),
      'paliwo',
    );
    const rows = [...table.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => /Paliwo/.test(r.textContent ?? ''))).toBe(true);
  });

  it('filters by category', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(
      within(screen.getByRole('region', { name: 'Filtry' })).getByRole(
        'combobox',
        {
          name: 'Kategoria',
        },
      ),
    );
    await user.click(
      await screen.findByRole('option', { name: 'Transport › Paliwo' }),
    );

    const rows = [...table.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    expect(
      rows.every((r) => /Transport › Paliwo/.test(r.textContent ?? '')),
    ).toBe(true);
  });

  it('explains when no transaction matches the filters', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.type(
      screen.getByRole('searchbox', { name: 'Szukaj' }),
      'zzz-nic',
    );

    expect(
      await screen.findByText('Żadna transakcja nie pasuje do filtrów'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(
      await screen.findByRole('table', { name: 'Lista transakcji' }),
    ).toBeInTheDocument();
  });

  it('edits a transaction in a dialog', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(
      within(table).getByRole('button', {
        name: /Edytuj transakcję: Wynagrodzenie/,
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Edytuj transakcję',
    });
    const amount = within(dialog).getByRole('textbox', { name: 'Kwota' });
    await user.clear(amount);
    await user.type(amount, '9999,99');
    await user.click(
      within(dialog).getByRole('button', { name: 'Zapisz zmiany' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        within(table).getByText('Wypłata').closest('tr'),
      ).toHaveTextContent(money(999999)),
    );
  });

  it('deletes a transaction after confirmation', async () => {
    const user = userEvent.setup();
    const table = await renderLoaded();

    await user.click(
      within(table).getByRole('button', {
        name: /Usuń transakcję: Wynagrodzenie/,
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć transakcję?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(within(table).queryByText('Wypłata')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        api.db.state.transactions.some(
          (t) => t.note === 'Wypłata' && t.date.startsWith('2026-09'),
        ),
      ).toBe(false),
    );
  });

  it('brings a deleted transaction back and says so when the API fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.delete('*/api/transactions/:id', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const table = await renderLoaded();

    await user.click(
      within(table).getByRole('button', {
        name: /Usuń transakcję: Wynagrodzenie/,
      }),
    );
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się usunąć transakcji. Wpis został przywrócony.',
    );
    expect(await within(table).findByText('Wypłata')).toBeInTheDocument();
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
      'Nie udało się wczytać transakcji.',
    );
    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('table', { name: 'Lista transakcji' }),
    ).toBeInTheDocument();
  });

  it('shows an empty state for a month without transactions, with the form still available', async () => {
    renderPage('/month/2026-05/transactions');

    expect(
      await screen.findByText('Brak transakcji w tym miesiącu'),
    ).toBeInTheDocument();
    // Today is not in May, so the default date is the 1st of the viewed month.
    expect(within(formRegion()).getByLabelText('Data')).toHaveValue(
      '2026-05-01',
    );
  });

  it('rejects an invalid month in the URL', () => {
    renderPage('/month/abc/transactions');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nieprawidłowy miesiąc w adresie.',
    );
  });
});
