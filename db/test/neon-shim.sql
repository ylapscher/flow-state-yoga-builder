-- Stands in for what Neon provides, so the migration can be tested locally.
create role anonymous nologin;
create role authenticated nologin;
create schema auth;
grant usage on schema auth to anonymous, authenticated;
create function auth.user_id() returns text language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub' $$;
-- Neon's default when "grant public schema access" is ticked.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
