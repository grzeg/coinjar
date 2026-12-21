import { setTelemetrySink, type TelemetrySink } from '@coinjar/shared-util';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './AppProviders';
import { RouteErrorPage } from './RouteErrorPage';

function Broken(): never {
  throw new Error('boom');
}

function renderBrokenRoute() {
  const router = createMemoryRouter([
    { path: '/', element: <Broken />, errorElement: <RouteErrorPage /> },
  ]);
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe('RouteErrorPage', () => {
  let sink: TelemetrySink;

  beforeEach(() => {
    sink = { trackEvent: vi.fn(), reportError: vi.fn() };
    setTelemetrySink(sink);
    // React and the router log every caught error; keep the output readable.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setTelemetrySink(null);
    vi.restoreAllMocks();
  });

  it('shows a Polish message with a way out instead of a blank page', async () => {
    renderBrokenRoute();

    expect(
      await screen.findByRole('heading', { name: 'Coś poszło nie tak' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Wróć do bieżącego miesiąca' }),
    ).toHaveAttribute('href', '/');
  });

  it('reports the error to monitoring', async () => {
    renderBrokenRoute();

    await screen.findByRole('heading', { name: 'Coś poszło nie tak' });

    expect(sink.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'boom' }),
    );
  });
});
