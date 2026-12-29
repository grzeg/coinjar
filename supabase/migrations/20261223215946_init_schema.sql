-- Initial schema (CLAUDE.md section 14.4).
-- RLS is enabled with no policies, so every table is closed to client roles.
-- Grants and policies come in the next migration (stage S2).

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  primary key (household_id, user_id)
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  unique (household_id, id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  parent_id uuid,
  sort_order int not null default 0 check (sort_order >= 0),
  archived boolean not null default false,
  color text check (color ~* '^#[0-9a-f]{6}$'),
  unique (household_id, id),
  unique nulls not distinct (household_id, parent_id, name),
  foreign key (household_id, parent_id)
    references public.categories (household_id, id) on delete restrict
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  date date not null, -- no time zone
  amount bigint not null check (amount > 0), -- grosze
  category_id uuid not null,
  note text check (char_length(note) <= 200),
  member_id uuid,
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (household_id, category_id)
    references public.categories (household_id, id) on delete restrict,
  foreign key (household_id, member_id)
    references public.members (household_id, id) on delete set null (member_id)
);

create index on public.transactions (household_id, date);

create table public.budget_plan_entries (
  household_id uuid not null references public.households on delete cascade,
  month date not null check (extract(day from month) = 1), -- first day of the month
  category_id uuid not null,
  planned bigint not null check (planned >= 0), -- grosze
  primary key (household_id, month, category_id),
  foreign key (household_id, category_id)
    references public.categories (household_id, id) on delete restrict
);

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.members enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budget_plan_entries enable row level security;

-- RLS does not cover TRUNCATE, and the default privileges grant it (with
-- REFERENCES and TRIGGER) to the client roles. Stage S2 grants what is needed.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public
  revoke all on tables from anon, authenticated;
