-- Proves who can and cannot reach what. Any failed check stops the run.
\set ON_ERROR_STOP on
create schema chk;
create function chk.ok(passed boolean, label text) returns void language plpgsql as
  $$ begin if passed is not true then raise exception 'FAILED: %', label; end if; raise notice 'ok - %', label; end $$;
create function chk.fails(statement text, label text) returns void language plpgsql as $$
begin
  begin execute statement; exception when others then raise notice 'ok - % (%)', label, sqlerrm; return; end;
  raise exception 'FAILED: % (statement was allowed)', label;
end $$;
create function chk.act_as(who text) returns void language sql as
  $$ select set_config('request.jwt.claims', case when who is null then '' else json_build_object('sub', who)::text end, false) $$;
grant usage on schema chk to public;
create temp table saved (id uuid, token text);
grant all on saved to public;

\set flow '''{}'', ''[{"poseId":"tree","seconds":30}]'''

set role authenticated;
select chk.act_as('alice');
insert into public.flows (name, options, steps) values ('Alice flow', :flow);
insert into saved (id) select id from public.flows;
insert into public.practice_sessions (flow_id, flow_name, seconds) select id, 'Alice flow', 600 from public.flows;
select chk.ok((select user_id from public.flows) = 'alice', 'new flows belong to the signed-in user');
select chk.fails($$insert into public.flows (user_id, name, options, steps) values ('bob','x','{}','[1]')$$, 'cannot create a flow for someone else');
select chk.fails($$update public.flows set share_token = 'guessable'$$, 'cannot choose a share token');
select chk.fails($$update public.flows set user_id = 'bob'$$, 'cannot give a flow away');
select chk.fails($$insert into public.flows (name, options, steps) values ('  ','{}','[1]')$$, 'blank name rejected');
select chk.fails($$insert into public.flows (name, options, steps) values ('x','{}','[]')$$, 'empty flow rejected');
select chk.fails($$insert into public.flows (name, options, steps) select 'x','{}', jsonb_agg(i) from generate_series(1,121) i$$, 'oversized flow rejected');

select chk.act_as('bob');
select chk.ok((select count(*) from public.flows) = 0, 'cannot see another user''s flows');
select chk.ok((select count(*) from public.practice_sessions) = 0, 'cannot see another user''s practice');
with u as (update public.flows set name = 'hacked' returning 1) select chk.ok((select count(*) from u) = 0, 'cannot edit another user''s flows');
with d as (delete from public.flows returning 1) select chk.ok((select count(*) from d) = 0, 'cannot delete another user''s flows');
select chk.fails(format('select public.set_flow_sharing(%L, true)', (select id from saved)), 'cannot share another user''s flow');
select chk.fails(format('insert into public.practice_sessions (flow_id, flow_name, seconds) values (%L, ''x'', 5)', (select id from saved)), 'cannot log practice against another user''s flow');

select chk.act_as(null);
select chk.ok((select count(*) from public.flows) = 0, 'a token with no user sees nothing');
select chk.fails($$insert into public.flows (name, options, steps) values ('x','{}','[1]')$$, 'a token with no user cannot write');

reset role; set role anonymous;
select chk.fails('select * from public.flows', 'signed-out visitors cannot read flows');
select chk.fails('select * from public.practice_sessions', 'signed-out visitors cannot read practice');
select chk.fails(format('select public.set_flow_sharing(%L, true)', (select id from saved)), 'signed-out visitors cannot change sharing');
select chk.ok(public.get_shared_flow(null) is null, 'a missing token does not match private flows');
select chk.ok(public.get_shared_flow('') is null, 'an empty token matches nothing');

reset role; set role authenticated;
select chk.act_as('alice');
update saved set token = public.set_flow_sharing(id, true);
select chk.ok((select public.set_flow_sharing(id, true) = token from saved), 'sharing twice keeps the same link');

reset role; set role anonymous; select chk.act_as(null);
select chk.ok((select public.get_shared_flow(token) ->> 'name' from saved) = 'Alice flow', 'the right token opens the flow');
select chk.ok((select not public.get_shared_flow(token) ?| array['user_id','id','share_token'] from saved), 'a shared flow does not reveal its owner');
select chk.ok((select public.get_shared_flow(left(token, 31)) is null from saved), 'a wrong token opens nothing');

reset role; set role authenticated; select chk.act_as('alice');
select chk.ok((select public.set_flow_sharing(id, false) is null from saved), 'sharing can be turned off');
select chk.ok((select public.get_shared_flow(token) is null from saved), 'the old link stops working');
select chk.ok((select public.set_flow_sharing(id, true) <> token from saved), 'sharing again makes a new link');
update public.flows set name = 'Renamed';
select chk.ok((select name from public.flows) = 'Renamed', 'owners can edit');
delete from public.flows;
select chk.ok((select count(*) = 1 and bool_and(flow_id is null) from public.practice_sessions), 'deleting a flow keeps practice history');
reset role;
