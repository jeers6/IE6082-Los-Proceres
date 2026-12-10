-- ============================================================
-- 03 - RLS Y PERMISOS DE public.profiles
-- ============================================================
-- OBJETIVO
--   - Conservar la política existente "Users can view own profile".
--   - Permitir al administrador leer todos los perfiles.
--   - Permitir a cada usuario actualizar únicamente su full_name.
--   - Bloquear cambios de dni, grade, section y role desde el cliente.
--
-- NO SE MODIFICAN FILAS NI SE ELIMINAN PERFILES.
--
-- NOTA IMPORTANTE
--   Los privilegios de columna aplican también a administradores.
--   Un administrador NO podrá cambiar role/dni/grade/section con un
--   UPDATE directo desde el frontend. Para roles existe
--   public.admin_set_user_role(...). Si en el futuro se requiere editar
--   dni/grade/section, deberá crearse una función SECURITY DEFINER
--   específica y auditada.
-- ============================================================

begin;

alter table public.profiles enable row level security;

-- ------------------------------------------------------------
-- Privilegios de tabla/columna
-- ------------------------------------------------------------
-- Dejar profiles con el mínimo privilegio posible para el cliente.
revoke all on table public.profiles from public, anon, authenticated;

-- Eliminar cualquier privilegio UPDATE por columna que hubiera quedado.
revoke update (
  id, full_name, dni, role, grade, section, created_at
) on public.profiles from public, anon, authenticated;

-- Único campo editable directamente por el usuario autenticado.
grant update (full_name) on public.profiles to authenticated;

-- Necesario para que PostgREST pueda leer según las políticas RLS.
grant select on public.profiles to authenticated;

-- ------------------------------------------------------------
-- Políticas RLS
-- ------------------------------------------------------------
-- La política "Users can view own profile" se conserva sin cambios.

drop policy if exists "profiles_admin_select_all" on public.profiles;
create policy "profiles_admin_select_all"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "profiles_update_self_limited" on public.profiles;
create policy "profiles_update_self_limited"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ------------------------------------------------------------
-- Trigger de protección de campos institucionales
-- ------------------------------------------------------------
drop trigger if exists protect_profile_fields_trigger on public.profiles;
create trigger protect_profile_fields_trigger
  before update on public.profiles
  for each row
  execute function public.protect_profile_fields();

commit;

-- Verificación posterior a esta fase
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'profiles'
order by policyname;

select grantee, privilege_type, column_name
from information_schema.role_column_grants
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type, column_name;

select n.nspname as schema_name,
       c.relname as table_name,
       t.tgname as trigger_name,
       pg_get_triggerdef(t.oid) as definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'profiles'
  and not t.tgisinternal;
