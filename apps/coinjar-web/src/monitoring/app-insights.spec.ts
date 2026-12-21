import {
  reportError,
  setTelemetrySink,
  trackEvent,
} from '@coinjar/shared-util';
import { ApplicationInsights } from '@microsoft/applicationinsights-web';
import { startMonitoring } from './app-insights';

const sdk = vi.hoisted(() => ({
  constructed: vi.fn(),
  loadAppInsights: vi.fn(),
  addTelemetryInitializer: vi.fn(),
  trackEvent: vi.fn(),
  trackException: vi.fn(),
}));

vi.mock('@microsoft/applicationinsights-web', () => ({
  ApplicationInsights: vi.fn(
    class {
      loadAppInsights = sdk.loadAppInsights;
      addTelemetryInitializer = sdk.addTelemetryInitializer;
      trackEvent = sdk.trackEvent;
      trackException = sdk.trackException;
      constructor(init: unknown) {
        sdk.constructed(init);
      }
    },
  ),
}));

describe('startMonitoring', () => {
  afterEach(() => {
    setTelemetrySink(null);
    vi.clearAllMocks();
  });

  it('starts nothing without a connection string', async () => {
    const started = await startMonitoring({
      connectionString: undefined,
      version: 'abc123',
    });

    expect(started).toBe(false);
    expect(ApplicationInsights).not.toHaveBeenCalled();
  });

  it('starts the SDK with cookies off', async () => {
    const started = await startMonitoring({
      connectionString: 'InstrumentationKey=test',
      version: 'abc123',
    });

    expect(started).toBe(true);
    expect(sdk.constructed).toHaveBeenCalledWith({
      config: {
        connectionString: 'InstrumentationKey=test',
        disableCookiesUsage: true,
      },
    });
    expect(sdk.loadAppInsights).toHaveBeenCalledOnce();
  });

  it('stamps every item with the app version', async () => {
    await startMonitoring({
      connectionString: 'InstrumentationKey=test',
      version: 'abc123',
    });
    const initializer = sdk.addTelemetryInitializer.mock
      .calls[0]?.[0] as (item: { tags?: Record<string, string> }) => void;
    const item: { tags?: Record<string, string> } = {};

    initializer(item);

    expect(item.tags?.['ai.application.ver']).toBe('abc123');
  });

  it('sends events and errors through the telemetry module', async () => {
    await startMonitoring({
      connectionString: 'InstrumentationKey=test',
      version: 'abc123',
    });
    const error = new Error('boom');

    trackEvent('transaction_created', { type: 'expense' });
    reportError(error);

    expect(sdk.trackEvent).toHaveBeenCalledWith(
      { name: 'transaction_created' },
      { type: 'expense' },
    );
    expect(sdk.trackException).toHaveBeenCalledWith({ exception: error });
  });

  it('does not throw when the SDK fails to start', async () => {
    sdk.loadAppInsights.mockImplementationOnce(() => {
      throw new Error('bad connection string');
    });

    await expect(
      startMonitoring({ connectionString: 'broken', version: 'abc123' }),
    ).resolves.toBe(false);
  });
});
