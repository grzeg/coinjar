-- Sample data for local development only. No real financial data.
-- Users and household membership are added with the E2E stage.

insert into public.households (id, name)
values ('10000000-0000-4000-8000-000000000001', 'Przykładowy dom');

insert into public.members (household_id, name)
values
  ('10000000-0000-4000-8000-000000000001', 'Osoba A'),
  ('10000000-0000-4000-8000-000000000001', 'Osoba B');

insert into public.categories (id, household_id, name, type, parent_id, sort_order)
select id::uuid, '10000000-0000-4000-8000-000000000001', name, type, parent_id::uuid, sort_order
from (values
  ('20000000-0000-4000-8000-000000000001', 'Wynagrodzenie', 'income', null, 0),
  ('20000000-0000-4000-8000-000000000002', '800+', 'income', null, 1),
  ('20000000-0000-4000-8000-000000000003', 'Jedzenie', 'expense', null, 2),
  ('20000000-0000-4000-8000-000000000004', 'Jedzenie dom', 'expense', '20000000-0000-4000-8000-000000000003', 0),
  ('20000000-0000-4000-8000-000000000005', 'Kawa', 'expense', '20000000-0000-4000-8000-000000000003', 1),
  ('20000000-0000-4000-8000-000000000006', 'Transport', 'expense', null, 3),
  ('20000000-0000-4000-8000-000000000007', 'Paliwo', 'expense', '20000000-0000-4000-8000-000000000006', 0)
) as c (id, name, type, parent_id, sort_order);

-- Dated relative to today, so the current and previous month are never empty.
insert into public.budget_plan_entries (household_id, month, category_id, planned)
select
  '10000000-0000-4000-8000-000000000001',
  (date_trunc('month', current_date) - make_interval(months => m))::date,
  category_id::uuid,
  planned
from generate_series(0, 1) as m
cross join (values
  ('20000000-0000-4000-8000-000000000001', 1850000),
  ('20000000-0000-4000-8000-000000000004', 180000),
  ('20000000-0000-4000-8000-000000000007', 40000)
) as p (category_id, planned);

insert into public.transactions (household_id, date, amount, category_id, note)
select
  '10000000-0000-4000-8000-000000000001',
  least(
    (date_trunc('month', current_date) - make_interval(months => m))::date + day - 1,
    current_date
  ),
  amount,
  category_id::uuid,
  note
from generate_series(0, 1) as m
cross join (values
  (10, 1850000, '20000000-0000-4000-8000-000000000001', 'Wypłata'),
  (2, 12540, '20000000-0000-4000-8000-000000000004', null),
  (8, 8720, '20000000-0000-4000-8000-000000000004', null),
  (5, 1600, '20000000-0000-4000-8000-000000000005', null),
  (12, 24300, '20000000-0000-4000-8000-000000000007', null)
) as t (day, amount, category_id, note);
