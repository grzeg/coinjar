begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

truncate public.households cascade; -- drops the local seed; rolled back below
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'first@example.com'),
  ('a0000000-0000-4000-8000-000000000002', 'second@example.com');

select ok(not has_function_privilege('anon', 'private.create_household(text, text[])', 'execute'), 'anon cannot execute');
select ok(not has_function_privilege('authenticated', 'private.create_household(text, text[])', 'execute'), 'authenticated cannot execute');
select ok(not has_function_privilege('service_role', 'private.create_household(text, text[])', 'execute'), 'service_role cannot execute');

select throws_like($$select private.create_household('Home', array[]::text[])$$, '%At least one%', 'needs an address');
select throws_like($$select private.create_household('Home', array['first@example.com', 'FIRST@example.com'])$$, '%distinct%', 'refuses duplicates');
select throws_like($$select private.create_household('Home', array['first@example.com', 'nobody@example.com'])$$, '%no. 2%', 'refuses an unknown address');
select is_empty($$select 1 from public.households$$, 'a failed call creates nothing');

select lives_ok($$select private.create_household('Home', array['First@example.com', 'second@example.com'])$$, 'creates the household');
select results_eq($$select role from public.household_members order by user_id$$, array['owner', 'member'], 'links both users');
select results_eq($$select count(*) from public.categories where type = 'income' and parent_id is null$$, array[9::bigint], 'income categories');
select results_eq($$select count(*) filter (where parent_id is null), count(*) filter (where parent_id is not null)
  from public.categories where type = 'expense'$$, $$values (15::bigint, 79::bigint)$$, 'expense tree');
select throws_like($$select private.create_household('Again', array['first@example.com'])$$, '%already exists%', 'only one household');

select * from finish();
rollback;
