-- Back to how it was. Added columns and tables stay (harmless), so no signup is lost, and people who use Google can still get in.
CREATE OR REPLACE FUNCTION public.dj_get(p_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.djs;
begin
  d := public._dj(p_key);
  return jsonb_build_object(
    'dj', jsonb_build_object('brand_name', d.brand_name, 'logo', d.logo, 'accent', d.accent, 'phone', d.phone, 'slug', d.slug, 'tagline', d.tagline, 'area', d.area, 'instagram', d.instagram, 'listed', d.listed, 'contract_template', d.contract_template),
    'events', coalesce((select jsonb_agg(public._event_json(e) order by e.created_at desc) from public.events e where e.dj_id = d.id and e.deleted_at is null), '[]'::jsonb),
    'trash', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'names', e.data->>'names', 'date', e.data->>'date', 'deleted_at', e.deleted_at) order by e.deleted_at desc)
                       from public.events e where e.dj_id = d.id and e.deleted_at > now() - interval '30 days'), '[]'::jsonb));
end $function$;
CREATE OR REPLACE FUNCTION public.dj_create_event(p_key text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.djs; e public.events;
begin
  d := public._dj(p_key);
  insert into public.events(dj_id, data) values (d.id, coalesce(p_data,'{}'::jsonb)) returning * into e;
  return public._event_json(e);
end $function$;
CREATE OR REPLACE FUNCTION public.dj_rotate_key(p_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.djs; k text := replace(gen_random_uuid()::text,'-','');
begin
  d := public._dj(p_key);
  update public.djs set admin_key = k where id = d.id;
  return jsonb_build_object('key', k);
end $function$;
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
        from public.djs d where d.listed) q), '[]'::jsonb),
    'feed', coalesce((select jsonb_agg(y) from (
        select jsonb_build_object('stars', p.stars, 'text', p.txt, 'name', p.name, 'at', p.at, 'type', p.type, 'brand_name', d.brand_name, 'slug', d.slug) as y
        from pub p join public.djs d on d.id = p.dj_id where d.listed and coalesce(p.txt,'') <> '' order by p.at desc limit 30) f), '[]'::jsonb));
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
  select * into d from public.djs where slug = p_slug;
  if not found then raise exception 'not found'; end if;
  return jsonb_build_object(
    'brand', jsonb_build_object('brand_name', d.brand_name, 'logo', d.logo, 'accent', d.accent, 'phone', d.phone, 'tagline', d.tagline, 'area', d.area, 'instagram', d.instagram, 'slug', d.slug),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('stars', (e.review->>'stars')::int, 'text', e.review->>'text', 'name', e.review->>'name', 'at', e.review->>'at', 'type', e.data->>'type') order by e.review->>'at' desc)
      from public.events e where e.dj_id = d.id and e.deleted_at is null and not e.is_demo and e.review is not null and e.review_public), '[]'::jsonb));
end $function$;
drop function if exists public.dj_signup(text,text,text,text,boolean), public.signup_status();
revoke all on function public.dj_link_google(text), public.owner_list(text), public.owner_set(text,uuid,text,int), public.owner_config(text,boolean,int) from public, anon, authenticated;
