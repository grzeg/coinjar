-- Grants, RLS policies and referential rules. Everything is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(78);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'insider@example.com'),
  ('a0000000-0000-4000-8000-000000000002', 'outsider@example.com');

insert into public.households (id, name) values
  ('b0000000-0000-4000-8000-000000000001', 'Home'),
  ('b0000000-0000-4000-8000-000000000002', 'Other');
insert into public.household_members (household_id, user_id) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002');
insert into public.members (id, household_id, name) values
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'A');
insert into public.categories (id, household_id, name, type) values
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Food', 'expense'),
  ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'Food', 'expense');
insert into public.transactions (household_id, date, amount, category_id, member_id) values
  ('b0000000-0000-4000-8000-000000000001', '2026-09-01', 100,
   'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001');
insert into public.budget_plan_entries (household_id, month, category_id, planned) values
  ('b0000000-0000-4000-8000-000000000001', '2026-09-01', 'd0000000-0000-4000-8000-000000000001', 500);

-- Exact policies and privileges: an extra one must fail the test.
select policies_are('public', 'households', array['members read their household']);
select policies_are('public', 'household_members', array['users read their own memberships']);
select policies_are('public', 'members', array['household members manage members']);
select policies_are('public', 'categories', array['household members manage categories']);
select policies_are('public', 'transactions', array['household members manage transactions']);
select policies_are('public', 'budget_plan_entries', array['household members manage the plan']);

select table_privs_are('public', t, 'anon', array[]::text[])
from unnest(array['households', 'household_members', 'members', 'categories', 'transactions', 'budget_plan_entries']) as t;
select table_privs_are('public', 'households', 'authenticated', array['SELECT']);
select table_privs_are('public', 'household_members', 'authenticated', array['SELECT']);
select table_privs_are('public', 'members', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE']);
select table_privs_are('public', 'categories', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE']);
select table_privs_are('public', 'budget_plan_entries', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE']);
select table_privs_are('public', 'transactions', 'authenticated', array['SELECT', 'DELETE']);
-- table_privs_are does not see column grants: list every explicit one.
select set_eq($$
  select c.relname::text, a.attname::text, acl.grantee::regrole::text, acl.privilege_type
  from pg_attribute as a
  join pg_class as c on c.oid = a.attrelid
  cross join lateral aclexplode(a.attacl) as acl
  where c.relnamespace = 'public'::regnamespace
$$, $$
  select 'transactions' as tbl, col, 'authenticated' as grantee, privilege
  from (values
    ('amount', 'INSERT'), ('amount', 'UPDATE'),
    ('category_id', 'INSERT'), ('category_id', 'UPDATE'),
    ('date', 'INSERT'), ('date', 'UPDATE'),
    ('household_id', 'INSERT'), ('id', 'INSERT'),
    ('member_id', 'INSERT'), ('member_id', 'UPDATE'),
    ('note', 'INSERT'), ('note', 'UPDATE')
  ) as expected (col, privilege)
$$, 'only transactions has column grants');
select schema_privs_are('private', 'anon', array[]::text[]);
select schema_privs_are('private', 'authenticated', array['USAGE']);
select ok(not has_function_privilege('anon', 'private.is_household_member(uuid)', 'execute'), 'anon cannot execute is_household_member');

-- anon holds no grant at all.
set local role anon;
select throws_ok($$select * from public.households$$, '42501', null, 'anon: households');
select throws_ok($$select * from public.household_members$$, '42501', null, 'anon: household_members');
select throws_ok($$select * from public.members$$, '42501', null, 'anon: members');
select throws_ok($$select * from public.categories$$, '42501', null, 'anon: categories');
select throws_ok($$select * from public.transactions$$, '42501', null, 'anon: transactions');
select throws_ok($$select * from public.budget_plan_entries$$, '42501', null, 'anon: budget_plan_entries');

-- A signed-in user of another household.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select is_empty($$select 1 from public.households where id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no household');
select is_empty($$select 1 from public.household_members where household_id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no memberships');
select is_empty($$select 1 from public.members where household_id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no members');
select is_empty($$select 1 from public.categories where household_id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no categories');
select is_empty($$select 1 from public.transactions where household_id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no transactions');
select is_empty($$select 1 from public.budget_plan_entries where household_id = 'b0000000-0000-4000-8000-000000000001'$$, 'outsider reads no plan');

select throws_ok($$insert into public.household_members (household_id, user_id)
  values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'outsider cannot join a household');
select throws_ok($$insert into public.members (household_id, name)
  values ('b0000000-0000-4000-8000-000000000001', 'X')$$, '42501', null, 'outsider cannot add a member');
select throws_ok($$insert into public.categories (household_id, name, type)
  values ('b0000000-0000-4000-8000-000000000001', 'X', 'expense')$$, '42501', null, 'outsider cannot add a category');
select throws_ok($$insert into public.transactions (household_id, date, amount, category_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-02', 1, 'd0000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'outsider cannot add a transaction');
select throws_ok($$insert into public.budget_plan_entries (household_id, month, category_id, planned)
  values ('b0000000-0000-4000-8000-000000000001', '2026-10-01', 'd0000000-0000-4000-8000-000000000001', 1)$$,
  '42501', null, 'outsider cannot add a plan entry');

-- Writes without WHERE or RETURNING do not involve the SELECT policy, so only
-- the UPDATE and DELETE policies protect the other household here.
select lives_ok($$update public.members set name = 'X'$$, 'blind update: members');
select lives_ok($$update public.categories set color = '#000000'$$, 'blind update: categories');
select lives_ok($$update public.transactions set amount = 1$$, 'blind update: transactions');
select lives_ok($$update public.budget_plan_entries set planned = 1$$, 'blind update: plan');
select lives_ok($$delete from public.transactions$$, 'blind delete: transactions');
select lives_ok($$delete from public.budget_plan_entries$$, 'blind delete: plan');
select lives_ok($$delete from public.members$$, 'blind delete: members');
select lives_ok($$delete from public.categories$$, 'blind delete: categories');

reset role;
select results_eq($$select name from public.members where household_id = 'b0000000-0000-4000-8000-000000000001'$$,
  array['A'], 'members untouched');
select results_eq($$select name, color from public.categories where household_id = 'b0000000-0000-4000-8000-000000000001'$$,
  $$values ('Food', null::text)$$, 'categories untouched');
select results_eq($$select amount from public.transactions where household_id = 'b0000000-0000-4000-8000-000000000001'$$,
  array[100::bigint], 'transactions untouched');
select results_eq($$select planned from public.budget_plan_entries where household_id = 'b0000000-0000-4000-8000-000000000001'$$,
  array[500::bigint], 'plan untouched');
set local role authenticated;

-- A household member.
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select results_eq($$select name from public.households$$, array['Home'], 'member sees only their household');
select results_eq($$select count(*) from public.transactions$$, array[1::bigint], 'member reads transactions');
select results_eq($$insert into public.transactions (household_id, date, amount, category_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-02', 200, 'd0000000-0000-4000-8000-000000000001')
  returning created_by$$, array['a0000000-0000-4000-8000-000000000001'::uuid], 'member adds a transaction');
select results_eq($$update public.transactions set amount = 300 where amount = 200 returning amount$$,
  array[300::bigint], 'member updates a transaction');
select results_eq($$delete from public.transactions where amount = 300 returning amount$$,
  array[300::bigint], 'member deletes a transaction');
select throws_ok($$insert into public.transactions (household_id, date, amount, category_id, created_by)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-02', 1, 'd0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002')$$, '42501', null, 'created_by cannot be forged');
select throws_ok($$update public.transactions set created_at = now()$$, '42501', null, 'created_at cannot be changed');

select results_eq($$insert into public.members (household_id, name)
  values ('b0000000-0000-4000-8000-000000000001', 'B') returning name$$, array['B'], 'member adds a member');
select results_eq($$select count(*) from public.members$$, array[2::bigint], 'member reads members');
select results_eq($$update public.members set name = 'C' where name = 'B' returning name$$, array['C'], 'member updates a member');
select results_eq($$delete from public.members where name = 'C' returning name$$, array['C'], 'member deletes a member');

select results_eq($$insert into public.categories (household_id, name, type)
  values ('b0000000-0000-4000-8000-000000000001', 'Car', 'expense') returning name$$, array['Car'], 'member adds a category');
select results_eq($$select count(*) from public.categories$$, array[2::bigint], 'member reads categories');
select results_eq($$update public.categories set name = 'Fuel' where name = 'Car' returning name$$, array['Fuel'], 'member updates a category');
select results_eq($$delete from public.categories where name = 'Fuel' returning name$$, array['Fuel'], 'member deletes a category');

select results_eq($$insert into public.budget_plan_entries (household_id, month, category_id, planned)
  values ('b0000000-0000-4000-8000-000000000001', '2026-10-01', 'd0000000-0000-4000-8000-000000000001', 700)
  returning planned$$, array[700::bigint], 'member adds a plan entry');
select results_eq($$select count(*) from public.budget_plan_entries$$, array[2::bigint], 'member reads the plan');
select results_eq($$update public.budget_plan_entries set planned = 800 where month = '2026-10-01' returning planned$$,
  array[800::bigint], 'member updates a plan entry');
select results_eq($$delete from public.budget_plan_entries where month = '2026-10-01' returning planned$$,
  array[800::bigint], 'member deletes a plan entry');

select throws_ok($$update public.transactions set household_id = 'b0000000-0000-4000-8000-000000000002',
  category_id = 'd0000000-0000-4000-8000-000000000002', member_id = null$$,
  '42501', null, 'member cannot move rows into another household');
select throws_ok($$update public.households set name = 'X'$$, '42501', null, 'member cannot rename the household');

-- Referential rules hold even for the table owner.
reset role;
-- A fresh one: the blind delete above removed the outsider's own category.
insert into public.categories (id, household_id, name, type) values
  ('d0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Home', 'expense');
select throws_ok($$insert into public.transactions (household_id, date, amount, category_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-03', 1, 'd0000000-0000-4000-8000-000000000003')$$,
  '23503', null, 'a transaction cannot use a category of another household');
select throws_ok($$insert into public.categories (household_id, name, type, parent_id)
  values ('b0000000-0000-4000-8000-000000000001', 'X', 'expense', 'd0000000-0000-4000-8000-000000000003')$$,
  '23503', null, 'a category cannot have a parent in another household');
insert into public.members (id, household_id, name) values
  ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'Z');
select throws_ok($$insert into public.transactions (household_id, date, amount, category_id, member_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-03', 1, 'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'a transaction cannot use a member of another household');
select throws_ok($$insert into public.budget_plan_entries (household_id, month, category_id, planned)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-01', 'd0000000-0000-4000-8000-000000000003', 1)$$,
  '23503', null, 'a plan entry cannot use a category of another household');
select throws_ok($$delete from public.categories where id = 'd0000000-0000-4000-8000-000000000001'$$,
  '23503', null, 'a used category cannot be deleted');
delete from public.members where id = 'c0000000-0000-4000-8000-000000000001';
select results_eq($$select count(*) from public.transactions
  where household_id = 'b0000000-0000-4000-8000-000000000001' and member_id is null$$,
  array[1::bigint], 'deleting a member keeps the transactions');

select * from finish();
rollback;
