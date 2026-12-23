-- BGC Directory: initial database setup
-- Run this ONCE in Supabase > SQL Editor.
-- Keep a copy in your repo at: supabase/migrations/001_initial_schema.sql

begin;

-- ============================================================
-- 1. TABLES
-- ============================================================

-- People allowed to add, edit and delete data
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.companies (
  id bigint generated always as identity primary key,
  name text not null unique check (trim(name) <> ''),
  logo_url text,
  description text,
  address text,
  maps_url text,
  email text,
  contact_number text,
  office_hours text,          -- optional
  projects text,              -- optional, text only
  created_at timestamptz not null default now()
);

-- A company can have one, several or no social media links
create table public.company_socials (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  platform text not null,     -- Facebook, Instagram, TikTok...
  url text not null
);

-- Product categories
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null unique check (trim(name) <> '')
);

create table public.products (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.companies (id) on delete cascade,
  category_id bigint not null references public.categories (id) on delete restrict,
  name text not null check (trim(name) <> ''),
  description text,
  price numeric(12, 2) check (price >= 0),  -- empty = company gave no price
  price_unit text,                          -- bag, piece, meter, kilo...
  image_url text,                           -- optional
  created_at timestamptz not null default now()
);

create table public.services (
  id bigint generated always as identity primary key,
  name text not null unique check (trim(name) <> '')
);

-- Which company offers which service
create table public.company_services (
  company_id bigint not null references public.companies (id) on delete cascade,
  service_id bigint not null references public.services (id) on delete cascade,
  primary key (company_id, service_id)
);

-- Featured Events on the Home page
create table public.events (
  id bigint generated always as identity primary key,
  title text not null check (trim(title) <> ''),
  description text,           -- optional
  event_date date,            -- optional
  image_url text,             -- optional
  created_at timestamptz not null default now()
);

create index on public.company_socials (company_id);
create index on public.products (company_id);
create index on public.products (category_id);
create index on public.company_services (service_id);

-- ============================================================
-- 2. SECURITY: everyone can read, only admins can change data
-- ============================================================

alter table public.admins enable row level security;
grant select on public.admins to authenticated;

-- A signed-in user can only check their own admin record
create policy "Read own admin record" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- True when the signed-in user is in the admins table
create function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Apply the same rules to every website table
do $$
declare
  t text;
begin
  foreach t in array array[
    'companies', 'company_socials', 'categories', 'products',
    'services', 'company_services', 'events'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);

    execute format(
      'create policy "Everyone can read" on public.%I
         for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "Admins can add" on public.%I
         for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admins can edit" on public.%I
         for update to authenticated
         using ((select public.is_admin()))
         with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admins can delete" on public.%I
         for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- ============================================================
-- 3. IMAGE STORAGE: logos, product photos, event photos
-- ============================================================

-- Anyone can view the images. Max 2 MB each, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp']);

create policy "Admins can list images" on storage.objects
  for select to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));

create policy "Admins can upload images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));

create policy "Admins can replace images" on storage.objects
  for update to authenticated
  using (bucket_id = 'images' and (select public.is_admin()))
  with check (bucket_id = 'images' and (select public.is_admin()));

create policy "Admins can delete images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));

commit;
