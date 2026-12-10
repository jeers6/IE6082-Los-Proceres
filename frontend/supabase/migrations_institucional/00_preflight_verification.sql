  -- ============================================================
-- 00 - VERIFICACIÓN PREVIA (SOLO LECTURA)
-- Proyecto: I.E. N.° 6082 Los Próceres
-- ============================================================
-- OBJETIVO
--   Confirmar el estado real antes de aplicar cualquier fase.
--   Este script NO crea, NO altera y NO elimina objetos.
--
-- IMPORTANTE
--   1. No ejecutar las fases 01-08 si el bloque VALIDACIÓN BLOQUEANTE falla.
--   2. No ejecutar nada hasta contar con un respaldo verificado.
--   3. Las consultas de este archivo son de diagnóstico.
--
-- RESPALDO RECOMENDADO (NO ejecutar desde este archivo)
--   A. Supabase Dashboard > Database > Backups:
--      - Confirmar que existe un backup reciente.
--      - Si el plan lo permite, crear un backup manual o verificar PITR.
--      - Anotar la hora exacta del respaldo.
--   B. Respaldo lógico local (usar una variable de entorno, nunca pegar
--      la cadena de conexión en el repositorio):
--
--      $env:SUPABASE_DB_URL = "postgresql://...@db.<ref>.supabase.co:5432/postgres"
--      pg_dump $env:SUPABASE_DB_URL --schema=public --format=custom `
--        --file="backup_public_$(Get-Date -Format yyyyMMdd_HHmm).dump"
--
--   C. Guardar las definiciones actuales:
--      pg_dump $env:SUPABASE_DB_URL --schema-only --schema=public `
--        --file="backup_schema_public_$(Get-Date -Format yyyyMMdd_HHmm).sql"
--
--   D. Verificar el respaldo:
--      pg_restore --list "backup_public_YYYYMMDD_HHMM.dump"
--      Comprobar que aparezcan public.profiles y sus datos.
-- ============================================================

-- 1) Contexto de conexión
select current_database() as database,
       current_user as db_user,
       current_setting('server_version') as server_version,
       now() as checked_at;

-- 2) Columnas reales de profiles
select ordinal_position,
       column_name,
       data_type,
       is_nullable,
       column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
order by ordinal_position;

-- 3) Restricciones de profiles (PK, UNIQUE, FK, CHECK)
select con.conname,
       con.contype,
       pg_get_constraintdef(con.oid) as definition
from pg_constraint con
join pg_class rel on rel.oid = con.conrelid
join pg_namespace nsp on nsp.oid = rel.relnamespace
where nsp.nspname = 'public'
  and rel.relname = 'profiles'
order by con.contype, con.conname;

-- 4) Perfiles existentes (resumen, sin contraseñas ni tokens)
select id,
       role,
       full_name,
       dni is not null as tiene_dni,
       grade,
       section,
       created_at
from public.profiles
order by role, created_at;

-- 5) RLS y políticas actuales
select relname as table_name,
       relrowsecurity as rls_enabled,
       relforcerowsecurity as rls_forced
from pg_class rel
join pg_namespace nsp on nsp.oid = rel.relnamespace
where nsp.nspname = 'public'
  and rel.relname in ('profiles','news','announcements','gallery_images')
order by relname;

select schemaname,
       tablename,
       policyname,
       roles,
       cmd,
       qual,
       with_check
from pg_policies
where schemaname in ('public','storage')
order by schemaname, tablename, policyname;

-- 6) Triggers actuales sobre auth.users y public.profiles
select n.nspname as schema_name,
       c.relname as table_name,
       t.tgname as trigger_name,
       pg_get_triggerdef(t.oid) as definition,
       t.tgenabled
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
  and (
    (n.nspname = 'auth' and c.relname = 'users')
    or (n.nspname = 'public' and c.relname = 'profiles')
  )
order by n.nspname, c.relname, t.tgname;

-- 7) Funciones existentes: propietario, SECURITY DEFINER y search_path
select n.nspname as schema_name,
       p.proname as function_name,
       pg_get_userbyid(p.proowner) as owner,
       p.prosecdef as security_definer,
       p.proconfig as settings,
       p.proacl as acl
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'handle_new_user',
    'is_admin',
    'get_user_role',
    'protect_profile_fields',
    'admin_set_user_role',
    'set_updated_at'
  )
order by p.proname;

-- 8) Definición actual de handle_new_user
select pg_get_functiondef('public.handle_new_user()'::regprocedure) as definition;

-- 9) Permisos actuales de las funciones
select routine_schema,
       routine_name,
       grantee,
       privilege_type,
       is_grantable
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name in (
    'handle_new_user',
    'is_admin',
    'get_user_role',
    'protect_profile_fields',
    'admin_set_user_role',
    'set_updated_at'
  )
order by routine_name, grantee, privilege_type;

-- 10) Permisos por columna en profiles
select grantee,
       privilege_type,
       column_name
from information_schema.role_column_grants
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type, column_name;

-- 11) Permisos de tabla en profiles
select grantee,
       privilege_type,
       is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type;

-- 12) Confirmar que las tablas nuevas todavía no existen
select to_regclass('public.news') as news,
       to_regclass('public.announcements') as announcements,
       to_regclass('public.gallery_images') as gallery_images;

-- 13) Bucket de Storage (si existe)
select id,
       name,
       public,
       file_size_limit,
       allowed_mime_types
from storage.buckets
where id = 'gallery';

-- ============================================================
-- VALIDACIÓN BLOQUEANTE
-- Si algo falla, detenerse y revisar manualmente antes de seguir.
-- ============================================================
do $$
declare
  v_missing text;
begin
  if to_regclass('public.profiles') is null then
    raise exception 'PRECONDICIÓN: no existe public.profiles.';
  end if;

  select string_agg(expected.column_name, ', ' order by expected.column_name)
    into v_missing
  from unnest(array['id','full_name','dni','role','grade','section','created_at']) as expected(column_name)
  where not exists (
    select 1
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'profiles'
      and c.column_name = expected.column_name
  );

  if v_missing is not null then
    raise exception 'PRECONDICIÓN: faltan columnas en public.profiles: %', v_missing;
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Users can view own profile'
  ) then
    raise exception 'PRECONDICIÓN: no existe la política "Users can view own profile".';
  end if;

  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth'
      and c.relname = 'users'
      and t.tgname = 'on_auth_user_created'
      and not t.tgisinternal
  ) then
    raise exception 'PRECONDICIÓN: no existe el trigger on_auth_user_created en auth.users.';
  end if;

  if not exists (
    select 1 from public.profiles where role = 'administrador'
  ) then
    raise exception 'PRECONDICIÓN: no existe ningún perfil con role = administrador.';
  end if;

  if to_regclass('public.news') is not null then
    raise exception 'PRECONDICIÓN: public.news ya existe. Revisar manualmente antes de continuar.';
  end if;

  if to_regclass('public.announcements') is not null then
    raise exception 'PRECONDICIÓN: public.announcements ya existe. Revisar manualmente antes de continuar.';
  end if;

  if to_regclass('public.gallery_images') is not null then
    raise exception 'PRECONDICIÓN: public.gallery_images ya existe. Revisar manualmente antes de continuar.';
  end if;

  raise notice 'PREFLIGHT OK: profiles, RLS, política base, trigger y administrador verificados.';
  raise notice 'PREFLIGHT OK: news, announcements y gallery_images no existen todavía.';
  raise notice 'Siguiente paso: confirmar respaldo y ejecutar 01_handle_new_user.sql.';
end;
$$;
