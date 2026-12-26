-- One saved game per account. The phone keeps the main copy and this is the synced one.
create table public.saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  state jsonb not null,
  -- Goes up by one on every change, so a phone can tell when another phone saved first.
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint state_is_a_save check (jsonb_typeof(state) = 'object' and state ? 'version'),
  constraint state_is_small check (octet_length(state::text) <= 65536)
);

create function public.bump_save() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.bump_save() from public, anon, authenticated;

create trigger bump_save before update on public.saves
for each row execute function public.bump_save();

alter table public.saves enable row level security;

create policy "Read your own save" on public.saves
for select to authenticated using ((select auth.uid()) = user_id);

create policy "Create your own save" on public.saves
for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Change your own save" on public.saves
for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Apps can only send the state. The database sets the owner, revision and time.
-- There is no delete: a save goes away with its account.
revoke all on public.saves from public, anon, authenticated;
grant select, insert (state), update (state) on public.saves to authenticated;
