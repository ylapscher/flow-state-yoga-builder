-- Yoga Flow schema for Neon (Data API + Managed Better Auth).
--
-- The browser talks to these tables directly, so every rule that matters is
-- enforced here. `auth.user_id()` is the signed-in user's id from their token.

begin;

create table public.flows (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null default auth.user_id(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  options     jsonb not null check (jsonb_typeof(options) = 'object' and octet_length(options::text) <= 1000),
  -- Poses, holds and notes in one value, so a flow is always saved whole.
  steps       jsonb not null check (
    jsonb_typeof(steps) = 'array'
    and jsonb_array_length(steps) between 1 and 120
    and octet_length(steps::text) <= 200000
  ),
  -- Null means private. Only set_flow_sharing() changes it.
  share_token text unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index flows_user_updated_idx on public.flows (user_id, updated_at desc);

create table public.practice_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      text not null default auth.user_id(),
  flow_id      uuid references public.flows (id) on delete set null,
  flow_name    text not null check (char_length(flow_name) between 1 and 80),
  seconds      integer not null check (seconds between 1 and 86400),
  completed_at timestamptz not null default now()
);

create index practice_sessions_user_idx on public.practice_sessions (user_id, completed_at desc);
create index practice_sessions_flow_idx on public.practice_sessions (flow_id);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger flows_touch before update of name, description, options, steps on public.flows
  for each row execute function public.touch_updated_at();

alter table public.flows enable row level security;
alter table public.practice_sessions enable row level security;

create policy "own flows" on public.flows for all to authenticated
  using ((select auth.user_id()) = user_id)
  with check ((select auth.user_id()) = user_id);

create policy "own practice" on public.practice_sessions for all to authenticated
  using ((select auth.user_id()) = user_id)
  with check (
    (select auth.user_id()) = user_id
    and (flow_id is null or exists (select 1 from public.flows f where f.id = flow_id))
  );

-- Turns the share link on or off. Turning it back on makes a new link, so an
-- old one never comes back to life.
create function public.set_flow_sharing(flow_id uuid, enabled boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  token text;
begin
  update public.flows f
     set share_token = case
       when not enabled then null
       else coalesce(f.share_token, replace(gen_random_uuid()::text, '-', ''))
     end
   where f.id = set_flow_sharing.flow_id and f.user_id = auth.user_id()
   returning f.share_token into token;
  if not found then
    raise exception 'Flow not found' using errcode = 'P0002';
  end if;
  return token;
end $$;

-- The only thing signed-out visitors can call. Needs the exact token, and
-- never returns who owns the flow.
create function public.get_shared_flow(token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', f.name, 'description', f.description, 'options', f.options, 'steps', f.steps
  )
  from public.flows f
  where f.share_token = get_shared_flow.token
$$;

-- Neon's "grant public schema access" option gives broad rights by default.
-- Start from nothing and grant only what the app uses.
revoke all on public.flows, public.practice_sessions from public, anonymous, authenticated;
revoke all on function public.touch_updated_at(), public.set_flow_sharing(uuid, boolean), public.get_shared_flow(text)
  from public, anonymous, authenticated;

grant usage on schema public to anonymous, authenticated;
grant select, delete on public.flows to authenticated;
grant insert (name, description, options, steps) on public.flows to authenticated;
grant update (name, description, options, steps) on public.flows to authenticated;
grant select, delete on public.practice_sessions to authenticated;
grant insert (flow_id, flow_name, seconds) on public.practice_sessions to authenticated;
grant execute on function public.set_flow_sharing(uuid, boolean) to authenticated;
grant execute on function public.get_shared_flow(text) to anonymous, authenticated;

commit;
