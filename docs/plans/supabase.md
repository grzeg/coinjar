# Supabase backend with Google sign-in

Status: approved to start on 2026-12-23. `CLAUDE.md` section 14 holds the schema and RLS rules; this file records the decisions on top of it and the rollout.

## Goal

Two people (the author and their spouse), each with their own Google account, share one household budget on several devices.

## Decisions

| Topic                         | Decision                                                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in                       | Google OAuth through Supabase Auth. Identity only: no access to Gmail or any other Google data.                                         |
| Sign-up                       | Both users sign in once, then "Allow new users to sign up" is turned off.                                                               |
| Household                     | One, created once by hand. No "create household" screen and no invitations.                                                             |
| Signed in without a household | A "no access" screen with a sign-out button.                                                                                            |
| Previews                      | Stay on MSW. Only Production talks to the Supabase project, so previews never touch real data.                                          |
| Tests                         | Vitest and Storybook stay on MSW. E2E uses a password test user on local Supabase. The email provider is disabled in the cloud project. |

E-mail addresses of real users never appear in the repository (it is public).

### Household setup

`create_household(name text, user_emails text[])` creates the household, links the existing users to it and inserts the default categories. `execute` is revoked from `public`, `anon` and `authenticated`, so it runs only from the Supabase SQL editor. This replaces the client-callable `create_household(name)` RPC from the first draft, which would have let each user end up in a separate household.

## Stages (one pull request each)

1. **S1 Infrastructure**: update the Supabase CLI, `supabase/` folder, Nx project, first migration, sample `seed.sql`, generated types.
2. **S2 RLS**: policies, `is_household_member`, `create_household`, pgTAP tests (an outsider can neither read nor write).
3. **S3 Data access**: client, mappers, Zod validation, `VITE_DATA_SOURCE=msw | supabase`.
4. **S4 Auth**: `libs/budget/feature-auth`, `useSession`, protected routes, sign-out with `queryClient.clear()`.
5. **S6 E2E**: Playwright against local Supabase, household isolation scenario.
6. **Rollout** (below).

S5 (yearly summary in the database) and S7 (realtime) are postponed.

## Importing the existing budget

There is no real data in the app to migrate. The history lives in Google Sheets and will be imported from a CSV export after the rollout; the import gets its own short spec once the column layout is known. The file is real financial data and is never committed.

## Rollout

Steps marked (manual) are done by the user in a web console.

1. (manual) Create the Supabase cloud project in an EU region.
2. (manual) Create a Google OAuth web client; its redirect URI is the project's `/auth/v1/callback`. Put the client ID and secret into Supabase. The secret never goes into the repository or a `VITE_*` variable.
3. (manual) Set the Site URL and redirect allow list to the production URL.
4. Apply migrations from CI (`supabase db push`).
5. (manual) Set the Vercel Production variables and redeploy.
6. (manual) Both users sign in once.
7. (manual) Turn new sign-ups off, then run `create_household` in the SQL editor.

## Backups and plan

- Free plan. The budget is entered daily, so pausing for inactivity is not expected to matter.
- The free plan has no backups. A scheduled GitHub Actions workflow in a separate **private** repository dumps the database daily (`supabase db dump`); the connection string is a secret of that repository. Dumps are financial data and may hold auth tokens, so they never reach this public repository, its artifacts or its logs.
- A restore from a dump is tried once before the backups are trusted. Set up as part of the rollout.
