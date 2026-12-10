-- ============================================================
-- 06 - TABLA public.gallery_images
-- ============================================================
-- OBJETIVO
--   Crear el catálogo de imágenes de la galería.
--   El archivo físico vivirá en el bucket privado "gallery".
--
-- COMPATIBILIDAD CON EL FRONTEND ACTUAL
--   src/pages/Admin.jsx inserta:
--     title, description, storage_path, public_url, mime_type,
--     size_bytes, published
--   src/pages/Gallery.jsx lee:
--     id, title, description, storage_path, public_url, published
--
-- IMPORTANTE
--   NO se agrega columna category porque el frontend actual todavía no la
--   envía. Los filtros "infraestructura" y "eventos" de la página pública
--   seguirán vacíos hasta implementar esa columna y su UI en una fase
--   posterior del frontend.
--
-- DEPENDENCIAS
--   - 02_core_functions.sql (is_admin, set_updated_at).
--   - El bucket "gallery" se prepara en 07_storage_gallery.sql.
-- ============================================================

begin;

do $$
begin
  if to_regclass('public.gallery_images') is not null then
    raise exception 'public.gallery_images ya existe. Detenerse y revisar manualmente; este script no modifica tablas existentes.';
  end if;
end;
$$;

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  title text,
  description text,
  storage_path text not null,
  public_url text,
  mime_type text,
  size_bytes bigint,
  published boolean not null default false,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_gallery_published
  on public.gallery_images (published, created_at desc);

drop trigger if exists set_gallery_updated_at on public.gallery_images;
create trigger set_gallery_updated_at
  before update on public.gallery_images
  for each row
  execute function public.set_updated_at();

alter table public.gallery_images enable row level security;

revoke all on table public.gallery_images from public, anon, authenticated;
grant select on table public.gallery_images to anon, authenticated;
grant insert, update, delete on table public.gallery_images to authenticated;

drop policy if exists "gallery_public_read_published" on public.gallery_images;
create policy "gallery_public_read_published"
  on public.gallery_images
  for select
  to anon, authenticated
  using (published = true);

drop policy if exists "gallery_admin_all" on public.gallery_images;
create policy "gallery_admin_all"
  on public.gallery_images
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.gallery_images is
  'Metadatos de imágenes de la galería. Archivos en el bucket privado gallery. Escritura solo administradores.';

commit;

-- Verificación posterior a esta fase
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'gallery_images'
order by ordinal_position;

select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'gallery_images'
order by policyname;
