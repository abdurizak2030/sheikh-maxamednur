-- SH MAXAMEDNUR database: the user table moves next to the other private tables, as in the
-- SH ANWAR database, before Neon Auth is switched on (Neon uses the "auth" schema for its own
-- functions). Nothing is deleted; every foreign key follows the table. Safe to run twice.
do $$
begin
  if to_regclass('auth.users') is not null and to_regclass('private.auth_users') is null then
    alter table auth.users set schema private;
    alter table private.users rename to auth_users;
  end if;
end $$;

-- Row-level policies in the later migrations use private.uid(), as in the SH ANWAR database.
create or replace function private.uid()
 returns uuid
 language sql
 stable
as $function$
  select nullif(
    coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
    ), ''
  )::uuid
$function$;

create or replace function public.find_user_id_by_email(p_email text)
 returns uuid
 language sql
 stable security definer
 set search_path to ''
as $function$
  select id from private.auth_users where lower(email) = lower(trim(p_email)) limit 1;
$function$;

create or replace function public.platform_overview(p_days integer default 30)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  v_since date := current_date - least(greatest(p_days, 1), 365);
begin
  if not private.is_super_admin() then
    raise exception 'super admin only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'tenants', (select count(*) from public.tenants),
    'apps', (select count(*) from public.tenant_apps),
    'users', (select count(*) from private.auth_users),
    'per_tenant', coalesce((
      select jsonb_agg(row_to_json(x) order by x.name)
      from (
        select t.id, t.name, t.slug, t.status,
          (select count(*) from public.tenant_memberships m where m.tenant_id = t.id and m.status = 'active') members,
          (select coalesce(sum(size_bytes), 0) from public.media_objects mo where mo.tenant_id = t.id and mo.status = 'uploaded') storage_bytes,
          (select coalesce(sum(hits), 0) from private.api_usage_daily u where u.tenant_id = t.id and u.day >= v_since) api_requests,
          (select count(*) from public.analytics_events e where e.tenant_id = t.id and e.created_at >= v_since) events
        from public.tenants t
      ) x
    ), '[]'::jsonb)
  );
end;
$function$;
