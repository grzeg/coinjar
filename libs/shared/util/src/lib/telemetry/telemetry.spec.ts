import {
  reportError,
  setTelemetrySink,
  trackEvent,
  type TelemetrySink,
} from './telemetry.js';

function createSink(): TelemetrySink {
  return { trackEvent: vi.fn(), reportError: vi.fn() };
}

describe('telemetry', () => {
  afterEach(() => {
    setTelemetrySink(null);
  });

  it('does nothing without a sink', () => {
    expect(() => {
      trackEvent('transaction_created', { type: 'expense' });
      reportError(new Error('boom'));
    }).not.toThrow();
  });

  it('forwards events to the sink', () => {
    const sink = createSink();
    setTelemetrySink(sink);

    trackEvent('transaction_created', { type: 'income' });

    expect(sink.trackEvent).toHaveBeenCalledWith('transaction_created', {
      type: 'income',
    });
  });

  it('forwards errors to the sink', () => {
    const sink = createSink();
    setTelemetrySink(sink);
    const error = new Error('boom');

    reportError(error);

    expect(sink.reportError).toHaveBeenCalledWith(error);
  });

  it('wraps a thrown non-Error value in an Error', () => {
    const sink = createSink();
    setTelemetrySink(sink);

    reportError('plain string');

    expect(sink.reportError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('stops forwarding after the sink is removed', () => {
    const sink = createSink();
    setTelemetrySink(sink);
    setTelemetrySink(null);

    trackEvent('transaction_created', { type: 'expense' });

    expect(sink.trackEvent).not.toHaveBeenCalled();
  });

  it('never lets a failing sink break the app', () => {
    setTelemetrySink({
      trackEvent: () => {
        throw new Error('sink down');
      },
      reportError: () => {
        throw new Error('sink down');
      },
    });

    expect(() => {
      trackEvent('transaction_created', { type: 'expense' });
      reportError(new Error('boom'));
    }).not.toThrow();
  });
});
