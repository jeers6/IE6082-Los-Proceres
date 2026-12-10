-- ============================================================
-- 01 - PRESERVAR Y ENDURECER public.handle_new_user()
-- ============================================================
-- OBJETIVO
--   Mantener el comportamiento actual del registro público:
--     - SECURITY DEFINER
--     - search_path = '' (vacío)
--     - full_name por defecto: 'Usuario'
--     - solo roles 'estudiante' o 'familia' desde el autorregistro
--
-- CAMBIOS RESPECTO DE LA VERSIÓN ACTUAL
--   1. Normaliza el rol con lower(...) para aceptar 'Familia'/'ESTUDIANTE'.
--   2. Agrega ON CONFLICT (id) DO NOTHING para que un perfil preexistente
--      no aborte la creación de la cuenta.
--   3. Usa 'Usuario' también cuando full_name llega vacío o con espacios.
--   4. Revoca EXECUTE de PUBLIC, anon y authenticated.
--      Las funciones de trigger no necesitan EXECUTE para dispararse.
--
-- NO SE MODIFICA EL TRIGGER on_auth_user_created.
--   CREATE OR REPLACE conserva el OID de la función y el trigger sigue
--   apuntando a ella. No se hace DROP TRIGGER.
--
-- REQUISITO PREVIO
--   Confirmar en 00_preflight_verification.sql que profiles.id es PK/UNIQUE,
--   porque ON CONFLICT (id) depende de ello.
--
-- REVERSIÓN
--   Ver 09_rollback.sql, sección "Restaurar handle_new_user original".
-- ============================================================

begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_role text;
begin
  v_role := lower(trim(coalesce(new.raw_user_meta_data ->> 'role', 'estudiante')));

  if v_role not in ('estudiante', 'familia') then
    v_role := 'estudiante';
  end if;

  insert into public.profiles (
    id, full_name, dni, role, grade, section
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Usuario'),
    new.raw_user_meta_data ->> 'dni',
    v_role,
    new.raw_user_meta_data ->> 'grade',
    new.raw_user_meta_data ->> 'section'
  )
  on conflict (id) do nothing;

  return new;
end;
$function$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

commit;

-- Verificación posterior a esta fase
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
