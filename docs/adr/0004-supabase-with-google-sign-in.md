# 0004. Supabase backend with Google sign-in

- Status: accepted
- Date: 2026-12-23

## Context

Data lives in each browser's `localStorage`. The budget must be shared by two people on several devices, and it is real financial data.

## Decision

- Supabase (Postgres, Auth, Row Level Security) replaces MSW in production.
- Sign-in with Google only. New sign-ups are turned off after both users exist.
- One shared household, set up by hand. Details: `docs/plans/supabase.md`.

## Alternatives considered

- **Export/import a file between devices.** Little work, but manual and easy to overwrite newer data with older.
- **E-mail magic link (first draft).** The built-in mail service is heavily rate limited and a PKCE link works only in the browser that asked for it.
- **E-mail and password.** Works everywhere, but adds passwords to remember and reset.
- **Vercel Deployment Protection.** Hides the page but does not sync anything.

## Consequences

- Sign-in depends on a Google account and a Google Cloud OAuth client.
- E2E cannot drive Google sign-in, so local tests use a password user; the Google flow is checked by hand.
- Previews keep using MSW, so the Supabase path is verified by local E2E, not on preview URLs.
