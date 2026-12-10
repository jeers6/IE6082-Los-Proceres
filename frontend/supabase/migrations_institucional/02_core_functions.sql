-- ============================================================
-- 02 - FUNCIONES BASE Y ADMINISTRATIVAS
-- ============================================================
-- OBJETIVO
--   Crear/reemplazar las funciones necesarias para RLS y para la
--   administración segura de roles.
--
-- PRINCIPIOS
--   - SECURITY DEFINER solo donde se necesita saltar RLS.
--   - SET search_path = '' y referencias completamente calificadas.
--   - EXECUTE mínimo: authenticated para RPC; anon solo donde una política
--     pública puede evaluar la función (get_user_role).
--   - Las funciones de trigger no se exponen a anon/authenticated.
--
-- IMPORTANTE
--   Ejecutar este script con un rol propietario de public.profiles
--   (normalmente postgres en el SQL Editor de Supabase). Si is_admin()
--   quedara a nombre de un rol sin bypass de RLS, la política que la usa
--   podría recursar. 08_post_migration_checks.sql verifica el propietario.
--
-- DEPENDENCIAS
--   - public.profiles debe existir (verificado en 00).
--   - Ejecutar antes de 03, 04, 05, 06 y 07.
--
-- NOTA SOBRE admin_set_user_role
--   Se agrega una protección para impedir degradar al último administrador.
--   Es una mejora de seguridad sobre la versión original del archivo de
--   migración. Si la institución no la desea, puede retirarse del cuerpo
--   de la función, pero se recomienda conservarla.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- ¿El usuario autenticado es administrador?
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    return false;
  end if;

  return exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'administrador'
  );
end;
$function$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin() from anon;
revoke all on function public.is_admin() from authenticated;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------
-- Rol del usuario autenticado (usado por comunicados)
-- ------------------------------------------------------------
create or replace function public.get_user_role()
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_role text;
begin
  if auth.uid() is null then
    return null;
  end if;

  select p.role
    into v_role
  from public.profiles p
  where p.id = auth.uid();

  return v_role;
end;
$function$;

revoke all on function public.get_user_role() from public;
revoke all on function public.get_user_role() from anon;
revoke all on function public.get_user_role() from authenticated;
grant execute on function public.get_user_role() to authenticated;
-- anon también necesita EXECUTE porque la política de comunicados puede
-- evaluar get_user_role() antes de descartar la rama por auth.uid() nulo.
-- La función devuelve NULL para anon y no expone datos.
grant execute on function public.get_user_role() to anon;

-- ------------------------------------------------------------
-- Protección de campos institucionales de profiles
--   - Usuarios normales: no pueden cambiar dni, grade, section ni role.
--   - Administradores: sí pueden (por ejemplo, vía admin_set_user_role).
--   - El privilegio de columna sigue siendo la primera barrera.
--
-- NOTA OPERATIVA
--   Fuera de una sesión autenticada (por ejemplo, SQL Editor), auth.uid()
--   es NULL e is_admin() devuelve false. Por eso una reparación manual de
--   role/dni/grade/section requiere desactivar temporalmente el trigger
--   (con autorización) o ejecutar el RPC como administrador autenticado.
-- ------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'UPDATE' then
    if not public.is_admin() then
      if new.dni is distinct from old.dni
         or new.grade is distinct from old.grade
         or new.section is distinct from old.section
         or new.role is distinct from old.role then
        raise exception 'No está autorizado para modificar DNI, grado, sección o rol.';
      end if;
    end if;

    return new;
  end if;

  return new;
end;
$function$;

revoke all on function public.protect_profile_fields() from public;
revoke all on function public.protect_profile_fields() from anon;
revoke all on function public.protect_profile_fields() from authenticated;

-- ------------------------------------------------------------
-- Cambio de rol administrativo
--   Invocable vía RPC por authenticated, pero valida internamente
--   que el ejecutor sea administrador.
-- ------------------------------------------------------------
create or replace function public.admin_set_user_role(
  target_user_id uuid,
  new_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_admin() then
    raise exception 'Solo administradores pueden asignar roles.';
  end if;

  if target_user_id is null then
    raise exception 'El usuario objetivo es obligatorio.';
  end if;

  new_role := lower(trim(new_role));

  if new_role is null
     or new_role not in ('estudiante', 'familia', 'docente', 'administrador') then
    raise exception 'Rol inválido.';
  end if;

  -- Evitar quedarse sin administradores.
  if new_role <> 'administrador'
     and exists (
       select 1
       from public.profiles p
       where p.id = target_user_id
         and p.role = 'administrador'
     )
     and not exists (
       select 1
       from public.profiles p
       where p.id <> target_user_id
         and p.role = 'administrador'
     ) then
    raise exception 'No se puede degradar al último administrador.';
  end if;

  update public.profiles
     set role = new_role
   where id = target_user_id;

  if not found then
    raise exception 'Usuario no encontrado en public.profiles.';
  end if;
end;
$function$;

revoke all on function public.admin_set_user_role(uuid, text) from public;
revoke all on function public.admin_set_user_role(uuid, text) from anon;
revoke all on function public.admin_set_user_role(uuid, text) from authenticated;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;

-- ------------------------------------------------------------
-- Actualización automática de updated_at
--   No necesita SECURITY DEFINER: solo modifica NEW.
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.set_updated_at() from anon;
revoke all on function public.set_updated_at() from authenticated;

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
  and p.proname in (
    'is_admin', 'get_user_role', 'protect_profile_fields',
    'admin_set_user_role', 'set_updated_at'
  )
order by p.proname;
