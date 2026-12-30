-- Grants, Row Level Security policies and household setup (CLAUDE.md section 14.5).

create schema private; -- not exposed through the Data API
grant usage on schema private to authenticated;

create function private.is_household_member(hid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = (select auth.uid())
  );
$$;

revoke execute on function private.is_household_member(uuid) from public;
grant execute on function private.is_household_member(uuid) to authenticated;

-- anon gets nothing; the previous migration already revoked the defaults.
grant select on public.households, public.household_members to authenticated;
grant select, insert, update, delete
  on public.members, public.categories, public.budget_plan_entries
  to authenticated;
-- Column grants: created_by and created_at always come from their defaults,
-- and a row's id and household never change.
grant select, delete on public.transactions to authenticated;
grant insert (id, household_id, date, amount, category_id, note, member_id),
  update (date, amount, category_id, note, member_id)
  on public.transactions to authenticated;

create policy "members read their household"
  on public.households for select to authenticated
  using (private.is_household_member(id));

create policy "users read their own memberships"
  on public.household_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy "household members manage members"
  on public.members for all to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "household members manage categories"
  on public.categories for all to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "household members manage transactions"
  on public.transactions for all to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

create policy "household members manage the plan"
  on public.budget_plan_entries for all to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

-- Run by hand in the SQL editor, once. The first address becomes the owner.
create function private.create_household(name text, user_emails text[])
returns uuid
language plpgsql set search_path = ''
as $$
declare
  hid uuid;
  uid uuid;
begin
  -- Serialises concurrent calls, so only one household can ever be created.
  lock table public.households in exclusive mode;
  if exists (select 1 from public.households) then
    raise exception 'A household already exists';
  end if;
  if coalesce(cardinality(user_emails), 0) = 0 then
    raise exception 'At least one e-mail address is required';
  end if;
  if (select count(distinct lower(e)) from unnest(user_emails) as e) <> cardinality(user_emails) then
    raise exception 'E-mail addresses must be distinct and not null';
  end if;

  insert into public.households (name) values (create_household.name) returning id into hid;

  for email_index in 1 .. cardinality(user_emails) loop
    begin
      select u.id into strict uid from auth.users as u
      where lower(u.email) = lower(user_emails[email_index]);
    exception
      when no_data_found or too_many_rows then
        -- The position, not the address: errors end up in logs.
        raise exception 'E-mail address no. % does not match exactly one user', email_index;
    end;
    insert into public.household_members (household_id, user_id, role)
    values (hid, uid, case when email_index = 1 then 'owner' else 'member' end);
  end loop;

  -- Default categories (CLAUDE.md section 13).
  insert into public.categories (household_id, name, type, sort_order)
  select hid, c.name, 'income', c.position - 1
  from unnest(array[
    'Wynagrodzenie', 'Nadgodziny', 'Świadczenia socjalne', 'Odsetki bankowe',
    'Sprzedaż (Allegro itp.)', '800+', 'Premie bankowe', 'Prezenty', 'Inne przychody'
  ]) with ordinality as c (name, position);

  with tree (name, position, leaves) as (
    values
      ('Jedzenie', 9, array['Jedzenie dom', 'Jedzenie na mieście', 'Słodycze', 'Alkohol', 'Kawa']),
      ('Dom', 10, array['Prąd', 'Woda', 'Śmieci', 'Gaz', 'Konserwacja i naprawy', 'Wyposażenie domu', 'Ubezpieczenie nieruchomości', 'Narzędzia', 'Ogród', 'Inne']),
      ('Transport', 11, array['Paliwo', 'Przeglądy i naprawy', 'Części', 'Ubezpieczenie auta', 'Wysyłki paczek', 'Bilety komunikacji', 'Autostrada', 'Parking', 'Myjnia', 'Inne']),
      ('Telekomunikacja', 12, array['Telefon', 'Internet', 'Serwisy streamingowe', 'Inne']),
      ('Opieka zdrowotna', 13, array['Lekarz', 'Badania', 'Lekarstwa', 'Inne']),
      ('Ubranie', 14, array['Dorośli', 'Dzieci']),
      ('Higiena', 15, array['Kosmetyki', 'Środki czystości', 'Fryzjer', 'Kosmetyczka', 'Soczewki kontaktowe', 'Inne']),
      ('Dzieci', 16, array['Pampersy', 'Kosmetyki', 'Prezenty', 'Zabawki / gry', 'Przedszkole — wyżywienie', 'Zajęcia dodatkowe', 'Wycieczki', 'Inne']),
      ('Rozrywka / Hobby', 17, array['Akwarium', 'Zwierzęta', 'Książki', 'Kino / koncerty', 'Szycie', 'Paznokcie', 'Wakacje / turystyka', 'Inne']),
      ('Inne wydatki', 18, array['Dobroczynność', 'Prezenty', 'Sprzęt RTV', 'Oprogramowanie', 'Edukacja / szkolenia', 'Usługi', 'Artykuły biurowe', 'Inne']),
      ('Spłata długów', 19, array['Kredyt / pożyczka']),
      ('Budowanie oszczędności', 20, array['PPK', 'Obligacje', 'Złoto', 'Poduszka finansowa', 'Lokaty', 'Inne']),
      ('Wydatki służbowe', 21, array['Wydatki służbowe']),
      ('Kościół', 22, array['Ofiara', 'Opłaty okolicznościowe', 'Fundusz remontowy', 'Inne']),
      ('Podatki', 23, array['Podatek od nieruchomości', 'Inne'])
  ),
  parents as (
    insert into public.categories (household_id, name, type, sort_order)
    select hid, t.name, 'expense', t.position from tree as t
    returning id, categories.name
  )
  insert into public.categories (household_id, name, type, parent_id, sort_order)
  select hid, leaf.name, 'expense', p.id, leaf.position - 1
  from parents as p
  join tree as t on t.name = p.name
  cross join unnest(t.leaves) with ordinality as leaf (name, position);

  return hid;
end;
$$;

revoke execute on function private.create_household(text, text[])
  from public, anon, authenticated, service_role;
