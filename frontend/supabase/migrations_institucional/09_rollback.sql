-- ============================================================
-- 09 - PLAN DE REVERSIÓN
-- ============================================================
-- LEER COMPLETO ANTES DE EJECUTAR.
--
-- PRINCIPIO
--   La reversión preferida es restaurar el backup, no borrar objetos.
--   Este archivo separa:
--     A. Reversión segura (sin pérdida de datos).
--     B. Reversión destructiva de módulos de contenido (comentada).
--     C. Restauración de handle_new_user (sin tocar auth.users).
--
-- ANTES DE CUALQUIER REVERSIÓN
--   1. Confirmar que existe un backup verificado.
--   2. Exportar las tablas nuevas si ya contienen información:
--        pg_dump $env:SUPABASE_DB_URL --schema=public `
--          --table=public.news `
--          --table=public.announcements `
--          --table=public.gallery_images `
--          --format=custom --file="backup_contenido_$(Get-Date -Format yyyyMMdd_HHmm).dump"
--   3. Exportar metadatos de Storage o confirmar que los archivos pueden
--      conservarse. Las políticas no borran archivos.
-- ============================================================


-- ============================================================
-- A. REVERSIÓN SEGURA (NO BORRA DATOS)
-- ============================================================
begin;

-- A.1 Quitar políticas de Storage creadas por esta migración.
--     Los archivos del bucket NO se eliminan.
drop policy if exists "gallery_read_published" on storage.objects;
drop policy if exists "gallery_admin_read_all" on storage.objects;
drop policy if exists "gallery_admin_delete" on storage.objects;
drop policy if exists "gallery_admin_update" on storage.objects;
drop policy if exists "gallery_admin_insert" on storage.objects;

-- A.2 Quitar trigger y políticas de profiles creadas por esta migración.
--     La política original "Users can view own profile" se conserva.
drop trigger if exists protect_profile_fields_trigger on public.profiles;

drop policy if exists "profiles_admin_select_all" on public.profiles;
drop policy if exists "profiles_update_self_limited" on public.profiles;

-- A.3 Nota sobre permisos de profiles
--     La migración dejó profiles con SELECT para authenticated y
--     UPDATE(full_name), sin privilegios para anon/PUBLIC. Esta sección A
--     no modifica esos ACL. Para restaurar el estado exacto anterior, usar
--     el backup o reaplicar los GRANT que haya mostrado 00_preflight.

commit;

-- Después de A:
--   - profiles conserva "Users can view own profile"; se pierden la lectura
--     administrativa y la política de autoactualización.
--   - news/announcements/gallery_images conservan sus políticas de tabla.
--   - storage.objects pierde las políticas de gallery; la galería no podrá
--     leer ni escribir archivos hasta reejecutar 07 o restaurar el backup.
--   - No se borran datos ni archivos.


-- ============================================================
-- B. REVERSIÓN DESTRUCTIVA DE CONTENIDO (COMENTADA)
-- ============================================================
-- PELIGRO: DROP TABLE elimina TODOS los datos de noticias, comunicados
-- y metadatos de galería. No es reversible sin backup.
-- NO descomentar en producción sin autorización explícita.
--
-- EJECUTAR LA SECCIÓN A ANTES DE ESTA SECCIÓN.
-- Si no se ejecutó A, el trigger protect_profile_fields_trigger todavía
-- depende de la función y el DROP FUNCTION fallará.
--
-- begin;
--
-- -- B.1 Quitar primero las políticas que dependen de funciones.
-- drop policy if exists "news_admin_all" on public.news;
-- drop policy if exists "news_public_read_published" on public.news;
-- drop policy if exists "announcements_admin_all" on public.announcements;
-- drop policy if exists "announcements_read_by_audience" on public.announcements;
-- drop policy if exists "gallery_admin_all" on public.gallery_images;
-- drop policy if exists "gallery_public_read_published" on public.gallery_images;
--
-- -- B.2 Quitar trigger y políticas de profiles si A no se ejecutó.
-- drop trigger if exists protect_profile_fields_trigger on public.profiles;
-- drop policy if exists "profiles_admin_select_all" on public.profiles;
-- drop policy if exists "profiles_update_self_limited" on public.profiles;
--
-- -- B.3 Eliminar tablas (pérdida de datos).
-- drop table if exists public.gallery_images;
-- drop table if exists public.announcements;
-- drop table if exists public.news;
--
-- -- B.4 Eliminar funciones que ya no tienen dependencias.
-- drop function if exists public.admin_set_user_role(uuid, text);
-- drop function if exists public.protect_profile_fields();
-- drop function if exists public.get_user_role();
-- drop function if exists public.is_admin();
-- drop function if exists public.set_updated_at();
--
-- commit;
--
-- B.5 Los archivos del bucket "gallery" NO se eliminan con las tablas.
--     Si se desea eliminarlos, hacerlo desde Storage o con la API de Storage,
--     después de confirmar el backup. Es una operación destructiva.


-- ============================================================
-- C. RESTAURAR handle_new_user ORIGINAL
-- ============================================================
-- No se toca el trigger on_auth_user_created.
-- CREATE OR REPLACE conserva el OID de la función.
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  insert into public.profiles (
    id, full_name, dni, role, grade, section
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Usuario'),
    new.raw_user_meta_data ->> 'dni',
    case
      when new.raw_user_meta_data ->> 'role' = 'familia'
        then 'familia'
      else 'estudiante'
    end,
    new.raw_user_meta_data ->> 'grade',
    new.raw_user_meta_data ->> 'section'
  );

  return new;
end;
$function$;

-- Mantener el endurecimiento de permisos.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

-- Si el preflight mostró que la versión original tenía EXECUTE para PUBLIC,
-- restaurar el ACL exacto. Descomentar solo si corresponde:
-- grant execute on function public.handle_new_user() to public;

commit;

-- Verificación final de la función restaurada
select n.nspname as schema_name,
       p.proname as function_name,
       pg_get_userbyid(p.proowner) as owner,
       p.prosecdef as security_definer,
       p.proconfig as settings
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'handle_new_user';

select pg_get_functiondef('public.handle_new_user()'::regprocedure) as definition;
