-- Self-signup, a trial month, Google sign-in on top of the private link, and an owner view.
-- Adds only. Existing links, keys and events are not touched. Existing accounts stay without limits ('founder').

set local lock_timeout = '3s'; -- never queue the live site behind a long lock: fail and try again instead

alter table public.djs
  add column if not exists plan text not null default 'founder',
  add column if not exists trial_ends_at timestamptz,
  add column if not exists contact_name text,
  add column if not exists source text not null default 'manual',
  add column if not exists is_owner boolean not null default false,
  add column if not exists auth_uid uuid,
  add column if not exists auth_email text,
  add column if not exists terms_at timestamptz;
alter table public.djs drop constraint if exists djs_plan_check;
alter table public.djs add constraint djs_plan_check check (plan in ('founder','trial','paid','paused'));
create unique index if not exists djs_auth_uid_key on public.djs(auth_uid) where auth_uid is not null;

create table if not exists public.app_config(
  id boolean primary key default true check (id),
  signup_open boolean not null default true,
  signup_cap int not null default 20,
  trial_days int not null default 30,
  salt text not null default replace(gen_random_uuid()::text,'-','')
);
insert into public.app_config default values on conflict do nothing;
create table if not exists public.signup_log(ip_hash text not null, at timestamptz not null default now(), opened boolean not null default false);
create index if not exists signup_log_at_idx on public.signup_log(at);
alter table public.app_config enable row level security;
alter table public.signup_log enable row level security;
revoke all on public.app_config, public.signup_log from public, anon, authenticated;
revoke all on public.join_requests from anon, authenticated; -- it was protected by RLS only

create or replace function public._account(d public.djs) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'plan', d.plan, 'trial_ends_at', d.trial_ends_at,
    'days_left', case when d.plan = 'trial' then greatest(0, ceil(extract(epoch from (d.trial_ends_at - now())) / 86400))::int end,
    'can_create', d.plan in ('founder','paid') or (d.plan = 'trial' and d.trial_ends_at > now()),
    'is_owner', d.is_owner, 'google', d.auth_uid is not null, 'google_email', d.auth_email);
$$;
create or replace function public._phone(p text) returns text language sql immutable set search_path to '' as $$
  select regexp_replace(regexp_replace(coalesce(p,''), '[^0-9]', '', 'g'), '^972', '0');
$$;
create or replace function public._taken() returns int language sql stable set search_path to '' as $$
  select count(*)::int from public.djs where source = 'self' and plan <> 'paused';
$$;
-- only a person who came through Google counts. An email signup in Supabase Auth opens nothing here
create or replace function public._google_uid() returns uuid language sql stable set search_path to '' as $$
  select case when nullif(current_setting('request.jwt.claims', true), '')::jsonb #>> '{app_metadata,provider}' = 'google' then auth.uid() end;
$$;

-- same answer as before, plus 'account'
create or replace function public.dj_get(p_key text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare d public.djs;
begin
  d := public._dj(p_key);
  return jsonb_build_object(
    'dj', jsonb_build_object('brand_name', d.brand_name, 'logo', d.logo, 'accent', d.accent, 'phone', d.phone, 'slug', d.slug, 'tagline', d.tagline, 'area', d.area, 'instagram', d.instagram, 'listed', d.listed, 'contract_template', d.contract_template),
    'account', public._account(d),
    'events', coalesce((select jsonb_agg(public._event_json(e) order by e.created_at desc) from public.events e where e.dj_id = d.id and e.deleted_at is null), '[]'::jsonb),
    'trash', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'names', e.data->>'names', 'date', e.data->>'date', 'deleted_at', e.deleted_at) order by e.deleted_at desc)
                       from public.events e where e.dj_id = d.id and e.deleted_at > now() - interval '30 days'), '[]'::jsonb));
end $$;

-- only opening a NEW event depends on the plan. Existing events, client links, contracts and the booth always work
create or replace function public.dj_create_event(p_key text, p_data jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.djs; e public.events;
begin
  d := public._dj(p_key);
  if not (public._account(d)->>'can_create')::boolean then raise exception 'trial_ended'; end if;
  if length(coalesce(p_data,'{}'::jsonb)::text) > 60000 then raise exception 'too large'; end if;
  if (select count(*) from public.events where dj_id = d.id and created_at > now() - interval '1 day') >= (case when d.plan = 'trial' then 25 else 100 end) then raise exception 'busy'; end if;
  insert into public.events(dj_id, data) values (d.id, coalesce(p_data,'{}'::jsonb)) returning * into e;
  return public._event_json(e);
end $$;

create or replace function public.signup_status() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('open', c.signup_open and c.signup_cap > n.taken, 'left', greatest(0, c.signup_cap - n.taken), 'days', c.trial_days)
  from public.app_config c, (select public._taken() as taken) n;
$$;

-- the browser makes the private key and sends it, so a lost answer can be asked for again and nothing is stranded
create or replace function public.dj_signup(p_new_key text, p_name text, p_phone text, p_brand text, p_terms boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c public.app_config; d public.djs; h jsonb; ip text; net text; iph text; u uuid := public._google_uid();
  ph text := public._phone(p_phone); nm text := trim(coalesce(p_name,'')); br text := trim(coalesce(p_brand,''));
begin
  if p_new_key is null or p_new_key !~ '^[0-9a-f]{32}$' then raise exception 'bad_key'; end if;
  select * into d from public.djs where admin_key = p_new_key;
  if found then return jsonb_build_object('key', d.admin_key, 'account', public._account(d)); end if; -- the same request, sent again
  if p_terms is not true then raise exception 'terms'; end if;
  if length(nm) < 2 or length(nm) > 80 then raise exception 'bad_name'; end if;
  if ph !~ '^0[0-9]{8,9}$' then raise exception 'bad_phone'; end if;
  if br = '' then br := nm; end if;
  begin h := current_setting('request.headers', true)::jsonb; exception when others then h := null; end;
  ip := coalesce(h->>'cf-connecting-ip', trim(split_part(h->>'x-forwarded-for', ',', 1)), '?');
  begin net := case when family(ip::inet) = 6 then host(network(set_masklen(ip::inet, 64))) else host(ip::inet) end; exception when others then net := ip; end; -- one home or phone network, not one address
  select * into c from public.app_config for update; -- one signup at a time, so the cap holds
  iph := encode(sha256(convert_to(c.salt || net, 'UTF8')), 'hex');
  if u is not null and exists (select 1 from public.djs where auth_uid = u) then raise exception 'google_taken'; end if;
  if not c.signup_open or public._taken() >= c.signup_cap then raise exception 'full'; end if;
  delete from public.signup_log where at < now() - interval '2 days';
  if (select count(*) from public.signup_log where ip_hash = iph and at > now() - interval '1 day') >= 6
    or (select count(*) from public.signup_log where opened and at > now() - interval '1 hour') >= 25 then raise exception 'busy'; end if;
  if exists (select 1 from public.djs where public._phone(phone) = ph) then
    insert into public.signup_log(ip_hash) values (iph); -- counted, so numbers cannot be probed freely
    return jsonb_build_object('error', 'phone_exists');
  end if;
  insert into public.signup_log(ip_hash, opened) values (iph, true);
  insert into public.djs(admin_key, brand_name, phone, contact_name, plan, trial_ends_at, source, auth_uid, auth_email, terms_at)
    values (p_new_key, left(br, 80), ph, nm, 'trial', now() + make_interval(days => c.trial_days), 'self', u, case when u is not null then left(current_setting('request.jwt.claims', true)::jsonb->>'email', 200) end, now()) returning * into d;
  update public.join_requests set handled = true where not handled and public._phone(phone) = ph;
  return jsonb_build_object('key', d.admin_key, 'account', public._account(d));
end $$;

-- Google only opens the door: it hands back the same private key the account already has
create or replace function public.dj_session() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare d public.djs; u uuid := public._google_uid();
begin
  if u is null then raise exception 'unauthorized'; end if;
  select * into d from public.djs where auth_uid = u;
  if not found then raise exception 'no_account'; end if;
  return jsonb_build_object('key', d.admin_key);
end $$;
create or replace function public.dj_link_google(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.djs; u uuid := public._google_uid();
begin
  if u is null then raise exception 'unauthorized'; end if;
  d := public._dj(p_key);
  if d.auth_uid is not null and d.auth_uid <> u then raise exception 'other_google'; end if; -- never replaced silently
  if exists (select 1 from public.djs where auth_uid = u and id <> d.id) then raise exception 'google_taken'; end if;
  update public.djs set auth_uid = u, auth_email = left(current_setting('request.jwt.claims', true)::jsonb->>'email', 200) where id = d.id;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.dj_unlink_google(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.djs;
begin
  d := public._dj(p_key); update public.djs set auth_uid = null, auth_email = null where id = d.id;
  return jsonb_build_object('ok', true);
end $$;
-- replacing a leaked link closes every other way in as well
create or replace function public.dj_rotate_key(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.djs; k text := replace(gen_random_uuid()::text,'-','');
begin
  d := public._dj(p_key);
  update public.djs set admin_key = k, auth_uid = null, auth_email = null where id = d.id;
  return jsonb_build_object('key', k);
end $$;

-- the shared DJ page lists full accounts only, and a frozen account has no public page
CREATE OR REPLACE FUNCTION public.directory()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with pub as (
    select e.dj_id, (e.review->>'stars')::int as stars, e.review->>'text' as txt, e.review->>'name' as name, e.review->>'at' as at, e.data->>'type' as type
    from public.events e where e.deleted_at is null and not e.is_demo and e.review is not null and e.review_public)
  select jsonb_build_object(
    'djs', coalesce((select jsonb_agg(x order by (x->>'count')::int desc, x->>'brand_name') from (
        select jsonb_build_object('slug', d.slug, 'brand_name', d.brand_name, 'logo', case when length(coalesce(d.logo,'')) < 60000 then d.logo end, 'accent', d.accent, 'tagline', d.tagline, 'area', d.area,
          'count', (select count(*) from pub p where p.dj_id = d.id), 'avg', (select round(avg(p.stars)::numeric,1) from pub p where p.dj_id = d.id)) as x
        from public.djs d where d.listed and d.plan in ('founder','paid')) q), '[]'::jsonb),
    'feed', coalesce((select jsonb_agg(y) from (
        select jsonb_build_object('stars', p.stars, 'text', p.txt, 'name', p.name, 'at', p.at, 'type', p.type, 'brand_name', d.brand_name, 'slug', d.slug) as y
        from pub p join public.djs d on d.id = p.dj_id where d.listed and d.plan in ('founder','paid') and coalesce(p.txt,'') <> '' order by p.at desc limit 30) f), '[]'::jsonb));
$function$;
CREATE OR REPLACE FUNCTION public.dj_public(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.djs;
begin
  if p_slug is null or length(p_slug) < 6 then raise exception 'not found'; end if;
  select * into d from public.djs where slug = p_slug and plan <> 'paused';
  if not found then raise exception 'not found'; end if;
  return jsonb_build_object(
    'brand', jsonb_build_object('brand_name', d.brand_name, 'logo', d.logo, 'accent', d.accent, 'phone', d.phone, 'tagline', d.tagline, 'area', d.area, 'instagram', d.instagram, 'slug', d.slug),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('stars', (e.review->>'stars')::int, 'text', e.review->>'text', 'name', e.review->>'name', 'at', e.review->>'at', 'type', e.data->>'type') order by e.review->>'at' desc)
      from public.events e where e.dj_id = d.id and e.deleted_at is null and not e.is_demo and e.review is not null and e.review_public), '[]'::jsonb));
end $function$;

-- the owner sees who joined and how much they use it, never their keys, clients or events
create or replace function public._owner(p_key text) returns public.djs language plpgsql stable security definer set search_path to '' as $$
declare d public.djs;
begin
  d := public._dj(p_key); if not d.is_owner then raise exception 'unauthorized'; end if; return d;
end $$;
create or replace function public.owner_list(p_key text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform public._owner(p_key);
  return jsonb_build_object(
    'config', (select jsonb_build_object('open', signup_open, 'cap', signup_cap, 'days', trial_days, 'taken', public._taken()) from public.app_config),
    'djs', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'brand', d.brand_name, 'name', d.contact_name, 'phone', d.phone, 'source', d.source, 'created_at', d.created_at, 'account', public._account(d),
        'events', (select count(*) from public.events e where e.dj_id = d.id and e.deleted_at is null and not e.is_demo),
        'last_at', (select max(e.updated_at) from public.events e where e.dj_id = d.id and not e.is_demo),
        'same_phone', d.phone is not null and (select count(*) from public.djs x where public._phone(x.phone) = public._phone(d.phone)) > 1) order by d.created_at desc) from public.djs d), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object('name', j.name, 'phone', j.phone, 'brand', j.brand, 'at', j.created_at) order by j.created_at desc) from public.join_requests j where not j.handled), '[]'::jsonb));
end $$;
create or replace function public.owner_set(p_key text, p_dj uuid, p_plan text, p_days int default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.djs;
begin
  perform public._owner(p_key);
  if p_plan not in ('founder','trial','paid','paused') then raise exception 'bad plan'; end if;
  if p_plan = 'trial' and (p_days is null or p_days < 1 or p_days > 365) then raise exception 'bad days'; end if;
  update public.djs set plan = p_plan, trial_ends_at = case when p_plan = 'trial' then greatest(now(), coalesce(trial_ends_at, now())) + make_interval(days => p_days) else trial_ends_at end
    where id = p_dj returning * into d;
  if not found then raise exception 'not found'; end if;
  return public._account(d);
end $$;
create or replace function public.owner_config(p_key text, p_open boolean, p_cap int) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  perform public._owner(p_key);
  if p_cap is null or p_cap < 0 or p_cap > 5000 then raise exception 'bad cap'; end if;
  update public.app_config set signup_open = coalesce(p_open, false), signup_cap = p_cap where id;
  return public.signup_status();
end $$;

revoke all on function public._account(public.djs), public._owner(text), public._phone(text), public._taken(), public._google_uid(), public.signup_status(), public.dj_signup(text,text,text,text,boolean), public.dj_session(), public.dj_link_google(text), public.dj_unlink_google(text),
  public.owner_list(text), public.owner_set(text,uuid,text,int), public.owner_config(text,boolean,int) from public, anon, authenticated;
grant execute on function public.signup_status(), public.dj_signup(text,text,text,text,boolean), public.dj_unlink_google(text), public.owner_list(text), public.owner_set(text,uuid,text,int), public.owner_config(text,boolean,int) to anon, authenticated;
grant execute on function public.dj_session(), public.dj_link_google(text) to authenticated;
