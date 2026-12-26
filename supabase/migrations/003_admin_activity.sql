-- BGC Directory: record what each admin does
-- Run this ONCE in Supabase > SQL Editor. Running it twice by accident is safe.
-- It adds one new table. Existing companies, products and photos are not changed.

begin;

-- ============================================================
-- 1. THE TABLE: one row per action
-- ============================================================

create table if not exists public.admin_activity (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  admin_email text not null,
  action text not null check (action in ('added', 'changed', 'deleted', 'imported')),
  item_type text not null,    -- company, product, category, service or event
  item_id bigint,             -- empty for an Excel import
  item_name text,             -- kept here, so it is readable even after a delete
  company_name text,          -- products only
  item_count integer not null default 1,        -- more than 1 for an Excel import
  changes jsonb not null default '{}'::jsonb    -- { "price": { "from": 285, "to": 290 } }
);

-- ============================================================
-- 2. SECURITY: admins can read it, nobody can add, edit or delete rows
-- ============================================================

alter table public.admin_activity enable row level security;
revoke all on public.admin_activity from anon, authenticated;
grant select on public.admin_activity to authenticated;

drop policy if exists "Admins can read activity" on public.admin_activity;
create policy "Admins can read activity" on public.admin_activity
  for select to authenticated using ((select public.is_admin()));

-- ============================================================
-- 3. THE RECORDERS: the database runs these by itself after every save
-- ============================================================

-- Who is making the change. Taken from the login, so it cannot be faked.
create or replace function public.activity_admin()
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'email', 'Supabase dashboard');
$$;

-- One company, product, category, service or event was added, changed or deleted
create or replace function public.record_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  item jsonb := coalesce(new_row, old_row);
  changed jsonb := '{}'::jsonb;
begin
  -- Deleting a company also deletes its products. Record only the company.
  if tg_op = 'DELETE' and item ? 'company_id' and not exists (
    select 1 from public.companies c where c.id = (item ->> 'company_id')::bigint
  ) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)), '{}')
      into changed
      from jsonb_each(new_row) n
      join jsonb_each(old_row) o using (key)
      where n.value is distinct from o.value;
    -- Save was clicked but nothing is different
    if changed = '{}'::jsonb then
      return null;
    end if;
  end if;

  insert into public.admin_activity
    (admin_email, action, item_type, item_id, item_name, company_name, changes)
  values (
    public.activity_admin(),
    case tg_op when 'INSERT' then 'added' when 'UPDATE' then 'changed' else 'deleted' end,
    tg_argv[0],
    (item ->> 'id')::bigint,
    coalesce(item ->> 'name', item ->> 'title'),
    (select c.name from public.companies c where c.id = (item ->> 'company_id')::bigint),
    changed
  );
  return null;
end;
$$;

-- Products were added: one from the form, or many at once from an Excel file
create or replace function public.record_new_products()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.admin_activity
    (admin_email, action, item_type, item_id, item_name, company_name, item_count)
  select
    public.activity_admin(),
    case when count(*) = 1 then 'added' else 'imported' end,
    'product',
    case when count(*) = 1 then min(p.id) end,
    case when count(*) = 1 then min(p.name) end,
    c.name,
    count(*)
  from new_rows p
  join public.companies c on c.id = p.company_id
  group by c.id, c.name;
  return null;
end;
$$;

-- The social media links or services of a company changed. They are saved right
-- after the company itself, so they are joined to that entry when there is one.
create or replace function public.record_company_details()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  company record;
  recent_id bigint;
  detail jsonb := jsonb_build_object(tg_argv[0], '{}'::jsonb);
begin
  for company in
    select c.id, c.name from public.companies c
    where c.id in (
      select r.company_id from changed_rows r
      -- Deleting a service also removes it from companies. Record only the service.
      where not (to_jsonb(r) ? 'service_id') or exists (
        select 1 from public.services s
        where s.id = (to_jsonb(r) ->> 'service_id')::bigint
      )
    )
  loop
    select a.id into recent_id
      from public.admin_activity a
      where a.item_type = 'company'
        and a.item_id = company.id
        and a.action in ('added', 'changed')
        and a.admin_email = public.activity_admin()
        and a.created_at > now() - interval '1 minute'
      order by a.id desc
      limit 1;

    if recent_id is not null then
      update public.admin_activity set changes = changes || detail where id = recent_id;
    else
      insert into public.admin_activity
        (admin_email, action, item_type, item_id, item_name, changes)
      values (public.activity_admin(), 'changed', 'company', company.id, company.name, detail);
    end if;
  end loop;
  return null;
end;
$$;

-- Only the database itself may run these
revoke execute on function
  public.activity_admin(), public.record_item(),
  public.record_new_products(), public.record_company_details()
  from public, anon, authenticated;

-- ============================================================
-- 4. CONNECT THE RECORDERS TO THE TABLES
-- ============================================================

create or replace trigger record_activity
  after insert or update or delete on public.companies
  for each row execute function public.record_item('company');
create or replace trigger record_activity
  after insert or update or delete on public.categories
  for each row execute function public.record_item('category');
create or replace trigger record_activity
  after insert or update or delete on public.services
  for each row execute function public.record_item('service');
create or replace trigger record_activity
  after insert or update or delete on public.events
  for each row execute function public.record_item('event');

create or replace trigger record_activity
  after update or delete on public.products
  for each row execute function public.record_item('product');
create or replace trigger record_new_activity
  after insert on public.products
  referencing new table as new_rows
  for each statement execute function public.record_new_products();

create or replace trigger record_added_activity
  after insert on public.company_socials
  referencing new table as changed_rows
  for each statement execute function public.record_company_details('social_links');
create or replace trigger record_removed_activity
  after delete on public.company_socials
  referencing old table as changed_rows
  for each statement execute function public.record_company_details('social_links');
create or replace trigger record_added_activity
  after insert on public.company_services
  referencing new table as changed_rows
  for each statement execute function public.record_company_details('services');
create or replace trigger record_removed_activity
  after delete on public.company_services
  referencing old table as changed_rows
  for each statement execute function public.record_company_details('services');

commit;

-- Tell the Supabase API about the new table right away
notify pgrst, 'reload schema';

-- Shows 10 rows when the setup worked
select event_object_table as table_name, trigger_name
from information_schema.triggers
where trigger_schema = 'public' and trigger_name like 'record\_%activity'
group by 1, 2
order by 1, 2;
