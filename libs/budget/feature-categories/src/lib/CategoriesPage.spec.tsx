import { createTestApi } from '@coinjar/budget-data-access/testing';
import { useUiStore } from '@coinjar/budget-state';
import { lightTheme } from '@coinjar/shared-ui';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { CategoriesPage } from './CategoriesPage';

let api: ReturnType<typeof createTestApi>;

// The full seed renders ~600 buttons and role queries get slow (and flaky on
// busy CI runners). These tests need only a few categories, so keep those.
const KEPT_TOP_LEVEL = ['Jedzenie', 'Ubranie', 'Wynagrodzenie'];

function trimSeed(db: ReturnType<typeof createTestApi>['db']) {
  const topIds = new Set(
    db.state.categories
      .filter((c) => c.parentId === null && KEPT_TOP_LEVEL.includes(c.name))
      .map((c) => c.id),
  );
  const kept = new Set(
    db.state.categories
      .filter((c) => topIds.has(c.id) || (c.parentId && topIds.has(c.parentId)))
      .map((c) => c.id),
  );
  db.state.categories = db.state.categories.filter((c) => kept.has(c.id));
  db.state.transactions = db.state.transactions.filter((t) =>
    kept.has(t.categoryId),
  );
  db.state.plan = db.state.plan.filter((p) => kept.has(p.categoryId));
}

beforeEach(() => {
  api = createTestApi();
  trimSeed(api.db);
  api.server.listen({ onUnhandledFrame: 'error' });
  useUiStore.setState({ collapsedCategoryIds: [] });
});

afterEach(() => {
  api.server.close();
});

function Wrapper({ children }: { children: ReactNode }) {
  // Fresh client per test, no retries: failures show up immediately.
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider theme={lightTheme}>{children}</ThemeProvider>
    </QueryClientProvider>
  );
}

async function renderPage() {
  render(<CategoriesPage />, { wrapper: Wrapper });
  return screen.findByRole('table', { name: 'Drzewo kategorii' });
}

/**
 * Names of the body rows in display order. Plain DOM on purpose: role queries
 * are slow on a table this big, and this runs inside `waitFor`.
 */
function rowNames(table: HTMLElement): string[] {
  return [...table.querySelectorAll('tbody tr')].map(
    (row) => row.querySelector('td')?.textContent ?? '',
  );
}

describe('CategoriesPage', () => {
  it('shows a skeleton while loading, then the expense tree', async () => {
    render(<CategoriesPage />, { wrapper: Wrapper });
    expect(screen.getByLabelText('Drzewo kategorii')).toHaveAttribute(
      'aria-busy',
      'true',
    );

    const table = await screen.findByRole('table', {
      name: 'Drzewo kategorii',
    });

    expect(within(table).getByText('Jedzenie')).toBeInTheDocument();
    expect(within(table).getByText('Jedzenie dom')).toBeInTheDocument();
    expect(within(table).queryByText('Wynagrodzenie')).not.toBeInTheDocument();
  });

  it('collapses and expands a category', async () => {
    const user = userEvent.setup();
    const table = await renderPage();

    await user.click(
      within(table).getByRole('button', { name: 'Zwiń Jedzenie' }),
    );
    expect(within(table).queryByText('Jedzenie dom')).not.toBeInTheDocument();

    await user.click(
      within(table).getByRole('button', { name: 'Rozwiń Jedzenie' }),
    );
    expect(within(table).getByText('Jedzenie dom')).toBeInTheDocument();
  });

  it('switches to income categories', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('tab', { name: 'Przychody' }));

    const table = screen.getByRole('table', { name: 'Drzewo kategorii' });
    expect(within(table).getByText('Wynagrodzenie')).toBeInTheDocument();
    expect(within(table).queryByText('Jedzenie')).not.toBeInTheDocument();
  });

  it('adds a subcategory', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole('button', { name: 'Dodaj podkategorię w Jedzenie' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Nowa podkategoria w „Jedzenie”',
    });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nazwa' }),
      'Piekarnia',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Zapisz' }));

    expect(await screen.findByText('Piekarnia')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds a top-level income category with the type chosen in the form', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Dodaj kategorię' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Nowa kategoria',
    });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nazwa' }),
      'Zwrot podatku',
    );
    await user.click(within(dialog).getByRole('combobox', { name: 'Typ' }));
    await user.click(await screen.findByRole('option', { name: 'Przychód' }));
    await user.click(within(dialog).getByRole('button', { name: 'Zapisz' }));

    await user.click(await screen.findByRole('tab', { name: 'Przychody' }));
    expect(await screen.findByText('Zwrot podatku')).toBeInTheDocument();
  });

  it('shows a validation message next to the field and keeps the dialog open', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Dodaj kategorię' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Nowa kategoria',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Zapisz' }));

    expect(await within(dialog).findByText('Podaj nazwę')).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it('shows the server error when a name is already taken', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole('button', { name: 'Dodaj podkategorię w Jedzenie' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nazwa' }),
      'Kawa',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Zapisz' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /unique/i,
    );
  });

  it('renames a category', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Zmień nazwę Kawa' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Zmień nazwę „Kawa”',
    });
    const name = within(dialog).getByRole('textbox', { name: 'Nazwa' });
    await user.clear(name);
    await user.type(name, 'Kawa i herbata');
    await user.click(within(dialog).getByRole('button', { name: 'Zapisz' }));

    expect(await screen.findByText('Kawa i herbata')).toBeInTheDocument();
  });

  it('archives and restores a category', async () => {
    const user = userEvent.setup();
    const table = await renderPage();

    await user.click(
      within(table).getByRole('button', { name: 'Zarchiwizuj Kawa' }),
    );
    expect(
      await within(table).findByText('Zarchiwizowana'),
    ).toBeInTheDocument();

    await user.click(
      within(table).getByRole('button', { name: 'Przywróć Kawa' }),
    );

    // Cheap text query first: the chip disappears once the list is refreshed.
    await waitFor(() =>
      expect(
        within(table).queryByText('Zarchiwizowana'),
      ).not.toBeInTheDocument(),
    );
    expect(
      within(table).getByRole('button', { name: 'Zarchiwizuj Kawa' }),
    ).toBeInTheDocument();
  });

  it('archives subcategories together with their parent', async () => {
    const user = userEvent.setup();
    const table = await renderPage();

    await user.click(
      within(table).getByRole('button', { name: 'Zarchiwizuj Ubranie' }),
    );

    // Parent plus its two subcategories (Dorośli, Dzieci).
    expect(await within(table).findAllByText('Zarchiwizowana')).toHaveLength(3);
  });

  it('moves a category down', async () => {
    const user = userEvent.setup();
    const table = await renderPage();
    const before = rowNames(table).filter((name) =>
      /^Jedzenie (dom|na mieście)/.test(name),
    );
    expect(before[0]).toMatch(/^Jedzenie dom/);

    await user.click(
      within(table).getByRole('button', { name: 'Przesuń w dół Jedzenie dom' }),
    );

    await waitFor(() => {
      const after = rowNames(table).filter((name) =>
        /^Jedzenie (dom|na mieście)/.test(name),
      );
      expect(after[0]).toMatch(/^Jedzenie na mieście/);
    });
  });

  it('disables moving the first category up', async () => {
    const table = await renderPage();

    expect(
      within(table).getByRole('button', { name: 'Przesuń w górę Jedzenie' }),
    ).toBeDisabled();
  });

  it('refuses to delete a used category and explains why', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Usuń Jedzenie dom' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć „Jedzenie dom”?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'zarchiwizuj',
    );
    expect(screen.getByText('Jedzenie dom')).toBeInTheDocument();
  });

  it('deletes an unused category', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Usuń Alkohol' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć „Alkohol”?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    await screen.findByRole('table');
    expect(await screen.findByText('Kawa')).toBeInTheDocument();
    expect(screen.queryByText('Alkohol')).not.toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const user = userEvent.setup();
    api.server.use(
      http.get('*/api/categories', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    render(<CategoriesPage />, { wrapper: Wrapper });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się wczytać kategorii.',
    );

    api.server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await screen.findByRole('table', { name: 'Drzewo kategorii' }),
    ).toBeInTheDocument();
  });

  it('invites to add the first category when there are none', async () => {
    api.db.state.categories = [];
    api.db.state.transactions = [];
    api.db.state.plan = [];
    render(<CategoriesPage />, { wrapper: Wrapper });

    expect(
      await screen.findByText('Nie masz jeszcze kategorii'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Dodaj pierwszą kategorię' }),
    ).toBeInTheDocument();
  });
});
