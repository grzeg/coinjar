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

`private.create_household(name text, user_emails text[])` (in the schema the Data API does not expose; the first address becomes the owner) creates the household, links the existing users to it and inserts the default categories. It raises and creates nothing unless every address matches exactly one existing user, and it refuses to run when a household already exists. `execute` is revoked from `public`, `anon`, `authenticated` and `service_role`, so the app and the API keys cannot call it; it is run by hand in the Supabase SQL editor. This replaces the client-callable `create_household(name)` RPC from the first draft, which would have let each user end up in a separate household.

## Stages (one pull request each)

1. **S1 Infrastructure**: update the Supabase CLI, `supabase/` folder, Nx project, first migration, sample `seed.sql`, generated types.
2. **S2 RLS**: explicit grants to `authenticated` only, nothing to `anon` (`select, insert, update, delete` on `members`, `categories`, `transactions`, `budget_plan_entries`; `select` on `households` and `household_members`; on `transactions` `insert` and `update` are column grants, so `created_by` and `created_at` cannot be set by a client and `household_id` cannot change), policies, `is_household_member` in a non-exposed `private` schema, `create_household`, pgTAP tests (an outsider can neither read nor write; `anon` has no table access).
3. **S3 Data access**: client, mappers, Zod validation, `VITE_DATA_SOURCE=msw | supabase` (default `msw`; the Supabase variables are required only for `supabase`, so previews keep building).
4. **S4 Auth**: `libs/budget/feature-auth`, `useSession`, route guards that apply only when the source is `supabase`, sign-out with `queryClient.clear()`.
5. **S6 E2E**: Playwright against local Supabase, household isolation scenario.
6. **Deployment job**: a GitHub Actions workflow running `supabase db push` on `main`. The access token, database password and project ref live in a GitHub environment restricted to `main`, never available to `pull_request` runs. The job is manual until the cloud project exists.
7. **Rollout** (below).

S5 (yearly summary in the database) and S7 (realtime) are postponed.

## Importing the existing budget

There is no real data in the app to migrate. The history lives in Google Sheets and will be imported from a CSV export after the rollout; the import gets its own short spec once the column layout is known. The file is real financial data and is never committed.

## Rollout

Steps marked (manual) are done by the user in a web console.

1. (manual) Create the Supabase cloud project in an EU region.
2. (manual) Create a Google OAuth web client; its redirect URI is the project's `/auth/v1/callback`. Put the client ID and secret into Supabase. The secret never goes into the repository or a `VITE_*` variable.
3. (manual) Set the Site URL and redirect allow list to the production URL.
4. (manual) Create the GitHub environment restricted to `main` and add the access token, database password and project ref as its secrets. Then start the deployment job by hand (`workflow_dispatch`) to apply the migrations.
5. (manual) Disable the Email provider and check that anonymous sign-ins are off. This comes before the publishable key is published.
6. (manual) Set the Vercel Production variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_DATA_SOURCE=supabase` and `VITE_ENABLE_MSW=false`, then redeploy.
7. (manual) Both users sign in once.
8. (manual) Check that `auth.users` holds only the two expected accounts, turn new sign-ups off, then run `select private.create_household(...)` in the SQL editor.

## Backups and plan

- Free plan. The budget is entered daily, so pausing for inactivity is not expected to matter.
- The free plan has no backups. A scheduled GitHub Actions workflow in a separate **private** repository dumps the database daily; the connection string is a secret of that repository. Dumps are financial data and may hold auth tokens, so they never reach this public repository, its artifacts or its logs.
  - `supabase db dump` saves only the schema by default, so there are three dumps: `--role-only`, schema, and `--data-only --use-copy`. The data dump must include `auth` users, because `household_members` references `auth.users`.
  - Use the session pooler connection string: the direct one is IPv6-only on the free plan and GitHub-hosted runners cannot reach it.
  - Dumps are kept as artifacts of the private repository for 30 days.
- A restore from a dump is tried once, comparing row counts, before the backups are trusted. Set up as part of the rollout.
