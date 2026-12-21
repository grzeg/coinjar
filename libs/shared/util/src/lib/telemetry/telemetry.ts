/**
 * Events the app may report, with their only allowed properties.
 * Adding an event here is a deliberate decision: no amounts, notes, category
 * names or other personal data (CLAUDE.md section 12, milestone 12).
 */
export interface TelemetryEvents {
  transaction_created: { type: 'income' | 'expense' };
}

export interface TelemetrySink {
  trackEvent(name: string, properties: object): void;
  reportError(error: Error): void;
}

// The sink is set once at startup (the app wires its monitoring tool here), so
// features can report without importing any monitoring SDK.
let sink: TelemetrySink | null = null;

export function setTelemetrySink(next: TelemetrySink | null): void {
  sink = next;
}

export function trackEvent<Name extends keyof TelemetryEvents>(
  name: Name,
  properties: TelemetryEvents[Name],
): void {
  safely(() => sink?.trackEvent(name, properties));
}

export function reportError(error: unknown): void {
  const normalised = error instanceof Error ? error : new Error(String(error));
  safely(() => sink?.reportError(normalised));
}

// Monitoring must never break the app it observes.
function safely(action: () => void): void {
  try {
    action();
  } catch {
    // Intentionally ignored.
  }
}
