import { setTelemetrySink } from '@coinjar/shared-util';

interface MonitoringOptions {
  /** Without a connection string nothing is started (local dev, previews). */
  connectionString: string | undefined;
  /** Links errors with a deployment. */
  version: string;
}

/**
 * Starts Application Insights and wires it into the telemetry module, so
 * features can report without importing the SDK (ADR 0003).
 * The SDK (~80 kB gzipped) is loaded only when a connection string is set, so
 * local dev and previews do not pay for it. Resolves to whether monitoring is
 * running. It never rejects: monitoring must not break the app.
 */
export async function startMonitoring({
  connectionString,
  version,
}: MonitoringOptions): Promise<boolean> {
  if (!connectionString) {
    return false;
  }

  try {
    const { ApplicationInsights } =
      await import('@microsoft/applicationinsights-web');
    const appInsights = new ApplicationInsights({
      config: {
        connectionString,
        // No cookies, so no consent banner is needed (ADR 0003).
        disableCookiesUsage: true,
      },
    });
    appInsights.loadAppInsights();
    appInsights.addTelemetryInitializer((item) => {
      item.tags = item.tags ?? [];
      item.tags['ai.application.ver'] = version;
    });

    setTelemetrySink({
      trackEvent: (name, properties) => {
        // Cast: the SDK wants an index signature that our event interfaces
        // lack; TelemetryEvents only allows plain string values.
        appInsights.trackEvent({ name }, properties as Record<string, string>);
      },
      reportError: (error) => {
        appInsights.trackException({ exception: error });
      },
    });
    return true;
  } catch {
    return false;
  }
}
