-- Getij · update naar versie 2
-- Plak dit in Supabase → SQL Editor → New query en klik Run.
-- Veilig om meerdere keren uit te voeren. Bestaande gegevens blijven staan.

-- Hulpfunctie: zijn twee gebruikers aan elkaar gekoppeld (in welke richting dan ook)?
create or replace function public.is_linked(a uuid, b uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from partner_links
    where (owner_id = a and partner_id = b) or (owner_id = b and partner_id = a)
  );
$$;
revoke all on function public.is_linked(uuid, uuid) from public, anon;
grant execute on function public.is_linked(uuid, uuid) to authenticated;

-- Gedeeld lijstje (boodschappen, benodigdheden). Zij is eigenaar, de partner mag lezen, toevoegen en afvinken.
create table if not exists public.shared_list (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  text text not null check (char_length(text) between 1 and 80),
  done boolean not null default false,
  added_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.shared_list enable row level security;
drop policy if exists "lijst lezen" on public.shared_list;
create policy "lijst lezen" on public.shared_list
  for select using (auth.uid() = owner_id or public.is_linked(owner_id, auth.uid()));
drop policy if exists "lijst toevoegen" on public.shared_list;
create policy "lijst toevoegen" on public.shared_list
  for insert with check ((auth.uid() = owner_id or public.is_linked(owner_id, auth.uid())) and added_by = auth.uid());
drop policy if exists "lijst bijwerken" on public.shared_list;
create policy "lijst bijwerken" on public.shared_list
  for update using (auth.uid() = owner_id or public.is_linked(owner_id, auth.uid()))
  with check (auth.uid() = owner_id or public.is_linked(owner_id, auth.uid()));
drop policy if exists "lijst verwijderen" on public.shared_list;
create policy "lijst verwijderen" on public.shared_list
  for delete using (auth.uid() = owner_id or public.is_linked(owner_id, auth.uid()));

-- Korte berichtjes tussen partners ("Ik neem chocolade mee").
create table if not exists public.partner_messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users on delete cascade,
  to_id uuid not null references auth.users on delete cascade,
  text text not null check (char_length(text) between 1 and 200),
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.partner_messages enable row level security;
drop policy if exists "berichten lezen" on public.partner_messages;
create policy "berichten lezen" on public.partner_messages
  for select using (auth.uid() = from_id or auth.uid() = to_id);
drop policy if exists "bericht sturen" on public.partner_messages;
create policy "bericht sturen" on public.partner_messages
  for insert with check (auth.uid() = from_id and public.is_linked(from_id, to_id));
drop policy if exists "bericht gelezen" on public.partner_messages;
create policy "bericht gelezen" on public.partner_messages
  for update using (auth.uid() = to_id) with check (auth.uid() = to_id);
drop policy if exists "bericht verwijderen" on public.partner_messages;
create policy "bericht verwijderen" on public.partner_messages
  for delete using (auth.uid() = from_id or auth.uid() = to_id);

-- Pushmeldingen: abonnementen per toestel
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "eigen abonnementen" on public.push_subscriptions;
create policy "eigen abonnementen" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Geplande meldingen. De app plant ze zelf in; de server stuurt ze alleen.
-- De server hoeft dus nooit cyclusgegevens te lezen.
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,   -- ontvanger
  owner_id uuid not null references auth.users on delete cascade,  -- wie het inplande
  kind text not null,
  send_at timestamptz not null,
  title text not null check (char_length(title) <= 80),
  body text not null check (char_length(body) <= 240),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reminders_due on public.reminders (send_at) where sent_at is null;
alter table public.reminders enable row level security;
drop policy if exists "meldingen zien" on public.reminders;
create policy "meldingen zien" on public.reminders
  for select using (auth.uid() = owner_id or auth.uid() = user_id);
drop policy if exists "meldingen plannen" on public.reminders;
create policy "meldingen plannen" on public.reminders
  for insert with check (
    auth.uid() = owner_id
    and (user_id = auth.uid() or (kind = 'direct' and public.is_linked(auth.uid(), user_id)))
  );
drop policy if exists "meldingen wissen" on public.reminders;
create policy "meldingen wissen" on public.reminders
  for delete using (auth.uid() = owner_id);

-- Account en alle gegevens definitief verwijderen (alles hangt aan auth.users met cascade)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Niet ingelogd';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
