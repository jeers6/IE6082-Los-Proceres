-- ============================================================
-- 07 - STORAGE: BUCKET PRIVADO "gallery" Y POLÍTICAS
-- ============================================================
-- ORDEN OBLIGATORIO
--   1. Crear el bucket ANTES de ejecutar este script.
--   2. El bucket debe ser PRIVADO.
--   3. Luego ejecutar las políticas.
--
-- CREACIÓN DEL BUCKET (elegir UNA opción)
--
--   Opción A - Dashboard (recomendada):
--     Storage > New bucket
--       Name: gallery
--       Public bucket: NO (privado)
--       File size limit: 5 MB (5242880 bytes)
--       Allowed MIME types:
--         image/jpeg
--         image/jpg
--         image/png
--         image/webp
--
--   Opción B - SQL opcional (crea solo si no existe; no modifica uno existente):
--     insert into storage.buckets (
--       id, name, public, file_size_limit, allowed_mime_types
--     )
--     values (
--       'gallery',
--       'gallery',
--       false,
--       5242880,
--       array['image/jpeg','image/jpg','image/png','image/webp']
--     )
--     on conflict (id) do nothing;
--
--   Si el bucket ya existe, NO ejecutar el INSERT anterior. Verificar su
--   configuración con la consulta de comprobación del final.
--
-- ADVERTENCIA DE SEGURIDAD
--   Si el bucket es público, las URLs directas permiten leer archivos
--   aunque gallery_images.published = false. El frontend usa URLs firmadas,
--   así que el bucket debe permanecer privado.
--
-- NOTA SOBRE PROPIEDAD
--   En algunos proyectos, storage.objects pertenece a un rol interno y el
--   SQL Editor puede rechazar CREATE POLICY. Si ocurre, crear las políticas
--   desde Storage > Policies en el Dashboard, usando las mismas expresiones.
--
-- NO SE ELIMINAN POLÍTICAS DESCONOCIDAS.
--   Solo se reemplazan las políticas con los nombres de este script.
--   Revisar en 00_preflight_verification.sql si existieran otras políticas
--   permisivas sobre storage.objects.
--
-- DEPENDENCIAS
--   - 06_gallery_images.sql (tabla usada por la política de lectura).
--   - 02_core_functions.sql (is_admin).
-- ============================================================

begin;

-- ------------------------------------------------------------
-- Escritura: solo administradores
-- ------------------------------------------------------------
drop policy if exists "gallery_admin_insert" on storage.objects;
create policy "gallery_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'gallery'
    and public.is_admin()
  );

drop policy if exists "gallery_admin_update" on storage.objects;
create policy "gallery_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'gallery'
    and public.is_admin()
  )
  with check (
    bucket_id = 'gallery'
    and public.is_admin()
  );

drop policy if exists "gallery_admin_delete" on storage.objects;
create policy "gallery_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'gallery'
    and public.is_admin()
  );

-- ------------------------------------------------------------
-- Lectura pública: solo archivos publicados en gallery_images
-- ------------------------------------------------------------
drop policy if exists "gallery_read_published" on storage.objects;
create policy "gallery_read_published"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'gallery'
    and exists (
      select 1
      from public.gallery_images gi
      where gi.storage_path = storage.objects.name
        and gi.published = true
    )
  );

-- ------------------------------------------------------------
-- Lectura administrativa: todos los archivos del bucket
-- ------------------------------------------------------------
drop policy if exists "gallery_admin_read_all" on storage.objects;
create policy "gallery_admin_read_all"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'gallery'
    and public.is_admin()
  );

commit;

-- ============================================================
-- VERIFICACIÓN POSTERIOR
-- ============================================================
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'gallery';

select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

-- Resultado esperado del bucket:
--   id = gallery
--   public = false
--   file_size_limit = 5242880
--   allowed_mime_types incluye image/jpeg, image/jpg, image/png, image/webp
