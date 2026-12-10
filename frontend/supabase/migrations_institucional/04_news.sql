-- ============================================================
-- 04 - TABLA public.news
-- ============================================================
-- OBJETIVO
--   Crear noticias/eventos/comunicados y sus políticas RLS.
--
-- COMPATIBILIDAD CON EL FRONTEND ACTUAL
--   src/pages/Admin.jsx inserta/actualiza:
--     title, excerpt, content, category, publish_date, published, featured
--   src/pages/News.jsx lee:
--     id, title, excerpt, content, category, publish_date, featured, published
--   Se conservan además slug, cover_image_url, author_id, created_at y
--   updated_at para uso futuro.
--
-- SEGURIDAD
--   - Lectura pública solo de filas published = true.
--   - Escritura (ALL) solo para administradores vía RLS.
--   - anon no recibe INSERT/UPDATE/DELETE.
--
-- DEPENDENCIAS
--   - 02_core_functions.sql (is_admin, set_updated_at).
-- ============================================================

begin;

do $$
begin
  if to_regclass('public.news') is not null then
    raise exception 'public.news ya existe. Detenerse y revisar manualmente; este script no modifica tablas existentes.';
  end if;
end;
$$;

create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique,
  excerpt text,
  content text,
  category text not null check (category in ('comunicado', 'evento', 'noticia')),
  cover_image_url text,
  published boolean not null default false,
  featured boolean not null default false,
  publish_date date,
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_news_published_date
  on public.news (published, publish_date desc);

create index idx_news_category
  on public.news (category);

create index idx_news_slug
  on public.news (slug);

drop trigger if exists set_news_updated_at on public.news;
create trigger set_news_updated_at
  before update on public.news
  for each row
  execute function public.set_updated_at();

alter table public.news enable row level security;

revoke all on table public.news from public, anon, authenticated;
grant select on table public.news to anon, authenticated;
grant insert, update, delete on table public.news to authenticated;

drop policy if exists "news_public_read_published" on public.news;
create policy "news_public_read_published"
  on public.news
  for select
  to anon, authenticated
  using (published = true);

drop policy if exists "news_admin_all" on public.news;
create policy "news_admin_all"
  on public.news
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.news is
  'Noticias, eventos y comunicados institucionales. Escritura solo administradores.';

commit;

-- Verificación posterior a esta fase
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'news'
order by ordinal_position;

select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'news'
order by policyname;
