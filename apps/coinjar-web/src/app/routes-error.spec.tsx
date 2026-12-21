import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './AppProviders';
import { routes } from './routes';

vi.mock('@coinjar/budget-feature-plan', () => ({
  PlanPage: function PlanPage(): never {
    throw new Error('plan page crashed');
  },
}));

describe('routes error handling', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the sidebar when a page crashes', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/month/2026-09/plan'],
    });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Coś poszło nie tak' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Główna nawigacja' }),
    ).toBeInTheDocument();
  });
});
