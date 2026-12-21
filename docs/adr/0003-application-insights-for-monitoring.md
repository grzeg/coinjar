# 0003. Azure Application Insights for monitoring

- Status: accepted
- Date: 2026-12-21

## Context

The stack named CloudWatch RUM for monitoring. Nothing was set up in AWS and no code used it yet (only unused env variables). The author works mostly with Azure, so Azure tooling is the one worth practising and the one that will actually be maintained.

## Decision

- Use Azure Application Insights through `@microsoft/applicationinsights-web`.
- One env variable: `VITE_APPINSIGHTS_CONNECTION_STRING`. It is built for browsers, so it may live in a `VITE_*` variable. The SDK starts only when it is set, so local dev and previews send nothing.
- Cookies are off (`disableCookiesUsage`), so no consent banner is needed. Sessions are less precise as a result.
- Features never import the SDK. `libs/shared/util` has a small telemetry module (`trackEvent`, `reportError`) that does nothing by default; the app wires Application Insights into it at startup. `type:util` stays free of third-party SDKs.
- Events carry no amounts, notes, category names or other personal data.

## Alternatives considered

- **CloudWatch RUM (the original plan).** Needs an app monitor, a Cognito identity pool and an allowed domain: three things to set up for a personal app, in a cloud the author does not use.
- **Sentry.** Better error grouping, but a third vendor and not the one the author wants to practise.
- **No monitoring.** Cheapest, but the Error Boundary and the event would have nowhere to report.

## Consequences

- `CLAUDE.md` (stack table, milestone 12, section 15.5) and `env.ts` change; the three `VITE_RUM_*` variables are removed.
- Azure setup (a workspace-based Application Insights resource and its connection string) is a separate step, done when the user wants real data.
- Switching the monitoring tool again means changing one adapter in the app, not the features.
