-- ============================================================
-- 05 - TABLA public.announcements
-- ============================================================
-- OBJETIVO
--   Crear comunicados institucionales segmentados por audiencia.
--
-- COMPATIBILIDAD CON EL FRONTEND ACTUAL
--   src/pages/Admin.jsx inserta/actualiza:
--     title, content, audience, publish_date, published
--   Valores de audience usados por el frontend:
--     'todos', 'estudiantes', 'familias', 'docentes'
--
-- SEGURIDAD
--   - Lectura pública solo de comunicados publicados y dirigidos a "todos".
--   - Usuarios autenticados ven además los dirigidos a su rol.
--   - Escritura solo administradores.
--
-- NOTA
--   Actualmente el frontend no muestra los comunicados en una página
--   pública. La tabla y sus políticas quedan preparadas para esa fase.
--
-- DEPENDENCIAS
--   - 02_core_functions.sql (is_admin, get_user_role, set_updated_at).
-- ============================================================

begin;

do $$
begin
  if to_regclass('public.announcements') is not null then
    raise exception 'public.announcements ya existe. Detenerse y revisar manualmente; este script no modifica tablas existentes.';
  end if;
end;
$$;

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  audience text not null check (audience in ('todos', 'estudiantes', 'familias', 'docentes')),
  published boolean not null default false,
  publish_date date,
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_announcements_published
  on public.announcements (published, publish_date desc);

create index idx_announcements_audience
  on public.announcements (audience);

drop trigger if exists set_announcements_updated_at on public.announcements;
create trigger set_announcements_updated_at
  before update on public.announcements
  for each row
  execute function public.set_updated_at();

alter table public.announcements enable row level security;

revoke all on table public.announcements from public, anon, authenticated;
grant select on table public.announcements to anon, authenticated;
grant insert, update, delete on table public.announcements to authenticated;

drop policy if exists "announcements_read_by_audience" on public.announcements;
create policy "announcements_read_by_audience"
  on public.announcements
  for select
  to anon, authenticated
  using (
    published = true
    and (
      audience = 'todos'
      or (
        auth.uid() is not null
        and (
          (audience = 'estudiantes' and public.get_user_role() = 'estudiante')
          or (audience = 'familias' and public.get_user_role() = 'familia')
          or (audience = 'docentes' and public.get_user_role() = 'docente')
        )
      )
    )
  );

drop policy if exists "announcements_admin_all" on public.announcements;
create policy "announcements_admin_all"
  on public.announcements
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.announcements is
  'Comunicados institucionales segmentados por audiencia. Escritura solo administradores.';

commit;

-- Verificación posterior a esta fase
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'announcements'
order by ordinal_position;

select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'announcements'
order by policyname;
