-- Grants, RLS policies and referential rules. Everything is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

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

select is_empty($$update public.members set name = 'X' where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider updates no members');
select is_empty($$update public.categories set name = 'X' where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider updates no categories');
select is_empty($$update public.transactions set amount = 1 where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider updates no transactions');
select is_empty($$update public.budget_plan_entries set planned = 1 where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider updates no plan');
select is_empty($$delete from public.members where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider deletes no members');
select is_empty($$delete from public.categories where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider deletes no categories');
select is_empty($$delete from public.transactions where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider deletes no transactions');
select is_empty($$delete from public.budget_plan_entries where household_id = 'b0000000-0000-4000-8000-000000000001' returning 1$$, 'outsider deletes no plan');

-- A household member.
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select results_eq($$select name from public.households$$, array['Home'], 'member sees only their household');
select results_eq($$select count(*) from public.transactions$$, array[1::bigint], 'member reads transactions');
select results_eq($$insert into public.transactions (household_id, date, amount, category_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-02', 200, 'd0000000-0000-4000-8000-000000000001')
  returning created_by$$, array['a0000000-0000-4000-8000-000000000001'::uuid], 'member adds a transaction');
select throws_ok($$update public.transactions set household_id = 'b0000000-0000-4000-8000-000000000002',
  category_id = 'd0000000-0000-4000-8000-000000000002', member_id = null$$,
  '42501', null, 'member cannot move rows into another household');
select throws_ok($$update public.households set name = 'X'$$, '42501', null, 'member cannot rename the household');

-- Referential rules hold even for the table owner.
reset role;
select throws_ok($$insert into public.transactions (household_id, date, amount, category_id)
  values ('b0000000-0000-4000-8000-000000000001', '2026-09-03', 1, 'd0000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'a transaction cannot use a category of another household');
select throws_ok($$insert into public.categories (household_id, name, type, parent_id)
  values ('b0000000-0000-4000-8000-000000000001', 'X', 'expense', 'd0000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'a category cannot have a parent in another household');
select throws_ok($$delete from public.categories where id = 'd0000000-0000-4000-8000-000000000001'$$,
  '23503', null, 'a used category cannot be deleted');
delete from public.members where id = 'c0000000-0000-4000-8000-000000000001';
select results_eq($$select count(*) from public.transactions
  where household_id = 'b0000000-0000-4000-8000-000000000001' and member_id is null$$,
  array[2::bigint], 'deleting a member keeps the transactions');

select * from finish();
rollback;
