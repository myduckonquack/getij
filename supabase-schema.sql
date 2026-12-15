-- Getij · database-schema voor Supabase
-- Plak dit hele bestand in Supabase → SQL Editor → New query, en klik Run.
--
-- Privacy-opzet:
--   * cycle_data     : al haar gegevens. Alleen zijzelf kan dit lezen of schrijven.
--   * partner_share  : alleen fase, cyclusdag en "wat ik nodig heb". Zij schrijft,
--                      de gekoppelde partner mag alleen lezen.
--   * partner_links  : wie aan wie gekoppeld is. Ontstaat alleen via een code die zij maakt.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('tracker','partner')),
  display_name text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "eigen profiel" on public.profiles;
create policy "eigen profiel" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create table if not exists public.cycle_data (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.cycle_data enable row level security;
drop policy if exists "alleen eigen cyclusdata" on public.cycle_data;
create policy "alleen eigen cyclusdata" on public.cycle_data
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.partner_links (
  owner_id uuid not null references auth.users on delete cascade,
  partner_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, partner_id)
);
alter table public.partner_links enable row level security;
drop policy if exists "koppeling zien" on public.partner_links;
create policy "koppeling zien" on public.partner_links
  for select using (auth.uid() = owner_id or auth.uid() = partner_id);
drop policy if exists "koppeling verbreken" on public.partner_links;
create policy "koppeling verbreken" on public.partner_links
  for delete using (auth.uid() = owner_id or auth.uid() = partner_id);
-- Geen insert-policy: koppelen kan alleen via accept_invite() hieronder.

create table if not exists public.partner_share (
  owner_id uuid primary key references auth.users on delete cascade,
  share jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.partner_share enable row level security;
drop policy if exists "eigenaar beheert deelinfo" on public.partner_share;
create policy "eigenaar beheert deelinfo" on public.partner_share
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "partner leest deelinfo" on public.partner_share;
create policy "partner leest deelinfo" on public.partner_share
  for select using (exists (
    select 1 from public.partner_links l
    where l.owner_id = partner_share.owner_id and l.partner_id = auth.uid()
  ));

create table if not exists public.partner_invites (
  code text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  expires_at timestamptz not null default now() + interval '2 days'
);
alter table public.partner_invites enable row level security;
drop policy if exists "eigen uitnodigingen" on public.partner_invites;
create policy "eigen uitnodigingen" on public.partner_invites
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create or replace function public.accept_invite(invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'Niet ingelogd';
  end if;
  select owner_id into v_owner
    from partner_invites
   where code = upper(trim(invite_code)) and expires_at > now();
  if v_owner is null then
    raise exception 'Deze code klopt niet of is verlopen';
  end if;
  if v_owner = auth.uid() then
    raise exception 'Je kunt jezelf niet als partner koppelen';
  end if;
  insert into partner_links(owner_id, partner_id)
       values (v_owner, auth.uid())
  on conflict do nothing;
  delete from partner_invites where code = upper(trim(invite_code));
  return v_owner;
end;
$$;
revoke all on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;
