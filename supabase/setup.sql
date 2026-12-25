-- La jungla de la Laura: taules i permisos. Cada persona només veu les seves dades.
create table if not exists plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  species text not null default '',
  place text not null default 'interior' check (place in ('interior','exterior')),
  care jsonb not null default '{}',
  watered_on date,
  created_at timestamptz not null default now()
);
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plant_id uuid not null references plants on delete cascade,
  path text not null,
  taken_on date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plant_id uuid not null references plants on delete cascade,
  kind text not null default 'Nota',
  body text not null default '',
  happened_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table plants enable row level security;
alter table photos enable row level security;
alter table entries enable row level security;

drop policy if exists own_plants on plants;
create policy own_plants on plants for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_photos on photos;
create policy own_photos on photos for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from plants p where p.id = plant_id and p.user_id = auth.uid()));
drop policy if exists own_entries on entries;
create policy own_entries on entries for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from plants p where p.id = plant_id and p.user_id = auth.uid()));

grant select, insert, update, delete on plants, photos, entries to authenticated;

insert into storage.buckets (id, name, public) values ('photos','photos',false) on conflict (id) do nothing;
drop policy if exists own_files on storage.objects;
create policy own_files on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Foto de portada triada
alter table public.plants add column if not exists cover uuid references public.photos(id) on delete set null;

-- Foto d'estudi separada de les reals
alter table public.photos add column if not exists studio boolean not null default false;

-- Cementiri
alter table public.plants add column if not exists archived_on date;

-- Intervals de reg i consulta per mantenir el projecte actiu
alter table public.plants add column if not exists water_summer int check (water_summer between 1 and 120), add column if not exists water_winter int check (water_winter between 1 and 120);
create or replace function public.ping() returns timestamptz language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.ping() to anon;

-- Lloc de casa
alter table public.plants add column if not exists room text not null default '';
