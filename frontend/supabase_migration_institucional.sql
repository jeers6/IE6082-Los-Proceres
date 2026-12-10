-- Migración integral y segura - I.E. N° 6082 Los Próceres
-- NO EJECUTAR AUTOMÁTICAMENTE. Para Supabase SQL Editor.
-- NO DESTRUCTIVO.

-- =====================================================
-- 1) EXTENSIONES
-- =====================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================
-- 2) FUNCIONES SECURITY DEFINER
-- =====================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'administrador'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;
  SELECT p.role INTO v_role
  FROM public.profiles p
  WHERE p.id = auth.uid();
  RETURN v_role;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;

-- (sin función prevent_role_change innecesaria)

-- Bloquear cambios directos de campos institucionales para usuarios no admin
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Si no es administrador, no permitir modificar campos institucionales
    IF NOT public.is_admin() THEN
      IF NEW.dni IS DISTINCT FROM OLD.dni OR
         NEW.grade IS DISTINCT FROM OLD.grade OR
         NEW.section IS DISTINCT FROM OLD.section OR
         NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'No está autorizado para modificar DNI, grado, sección o rol.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.protect_profile_fields() TO authenticated;

-- Procedimiento administrativo EXPLÍCITO y SEGURO para asignar/cambiar roles
-- SOLO ejecutable por administradores autenticados (verificado internamente)
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  target_user_id uuid,
  new_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Solo administradores pueden asignar roles.';
  END IF;
  IF new_role NOT IN ('estudiante', 'familia', 'docente', 'administrador') THEN
    RAISE EXCEPTION 'Rol inválido.';
  END IF;
  UPDATE public.profiles
  SET role = new_role
  WHERE id = target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado en profiles.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
  v_full_name text;
  v_dni text;
  v_grade text;
  v_section text;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email);
  v_dni := NEW.raw_user_meta_data ->> 'dni';
  v_grade := NEW.raw_user_meta_data ->> 'grade';
  v_section := NEW.raw_user_meta_data ->> 'section';
  v_role := LOWER(COALESCE(NEW.raw_user_meta_data ->> 'role', 'estudiante'));

  IF v_role NOT IN ('estudiante', 'familia') THEN
    v_role := 'estudiante';
  END IF;

  INSERT INTO public.profiles (id, full_name, dni, role, grade, section)
  VALUES (NEW.id, v_full_name, v_dni, v_role, v_grade, v_section)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 3) TABLAS
-- =====================================================
CREATE TABLE IF NOT EXISTS public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE,
  excerpt text,
  content text,
  category text NOT NULL CHECK (category IN ('comunicado','evento','noticia')),
  cover_image_url text,
  published boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  publish_date date,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_published_date ON public.news (published, publish_date DESC);
CREATE INDEX IF NOT EXISTS idx_news_category ON public.news (category);
CREATE INDEX IF NOT EXISTS idx_news_slug ON public.news (slug);

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('todos','estudiantes','familias','docentes')),
  published boolean NOT NULL DEFAULT false,
  publish_date date,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_published ON public.announcements (published, publish_date DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_audience ON public.announcements (audience);

CREATE TABLE IF NOT EXISTS public.gallery_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  description text,
  storage_path text NOT NULL,
  public_url text,
  mime_type text,
  size_bytes bigint,
  published boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_published ON public.gallery_images (published, created_at DESC);

-- Triggers
DROP TRIGGER IF EXISTS set_news_updated_at ON public.news;
CREATE TRIGGER set_news_updated_at BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_announcements_updated_at ON public.announcements;
CREATE TRIGGER set_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_gallery_updated_at ON public.gallery_images;
CREATE TRIGGER set_gallery_updated_at BEFORE UPDATE ON public.gallery_images FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS prevent_profile_role_change ON public.profiles;
DROP FUNCTION IF EXISTS public.prevent_role_change();
-- Privilegios mínimos: revocar UPDATE general y por columna
REVOKE UPDATE ON public.profiles FROM authenticated;
REVOKE UPDATE ON public.profiles FROM anon;
REVOKE UPDATE (role) ON public.profiles FROM authenticated;
REVOKE UPDATE (role) ON public.profiles FROM anon;
REVOKE UPDATE (dni) ON public.profiles FROM authenticated;
REVOKE UPDATE (grade) ON public.profiles FROM authenticated;
REVOKE UPDATE (section) ON public.profiles FROM authenticated;
-- Otorgar UPDATE únicamente sobre full_name
GRANT UPDATE (full_name) ON public.profiles TO authenticated;

DROP TRIGGER IF EXISTS protect_profile_fields_trigger ON public.profiles;
CREATE TRIGGER protect_profile_fields_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- =====================================================
-- 4) RLS - PROFILES (conservar política existente)
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- NO DUPLICAR "Users can view own profile" - ya existe
DROP POLICY IF EXISTS "profiles_admin_select_all" ON public.profiles;
CREATE POLICY "profiles_admin_select_all"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Actualización propia muy limitada: solo campos no institucionales si se desea
-- Protegido fuertemente por triggers
DROP POLICY IF EXISTS "profiles_update_self_limited" ON public.profiles;
CREATE POLICY "profiles_update_self_limited"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- =====================================================
-- 5) RLS - NEWS / ANNOUNCEMENTS / GALLERY
-- =====================================================
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

-- NEWS
DROP POLICY IF EXISTS "news_public_read_published" ON public.news;
CREATE POLICY "news_public_read_published"
  ON public.news FOR SELECT TO anon, authenticated
  USING (published = true);

DROP POLICY IF EXISTS "news_admin_all" ON public.news;
CREATE POLICY "news_admin_all"
  ON public.news FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ANNOUNCEMENTS
DROP POLICY IF EXISTS "announcements_read_by_audience" ON public.announcements;
CREATE POLICY "announcements_read_by_audience"
  ON public.announcements FOR SELECT TO anon, authenticated
  USING (
    published = true
    AND (
      audience = 'todos'
      OR (
        auth.uid() IS NOT NULL
        AND (
          (audience = 'estudiantes' AND public.get_user_role() = 'estudiante')
          OR (audience = 'familias' AND public.get_user_role() = 'familia')
          OR (audience = 'docentes' AND public.get_user_role() = 'docente')
        )
      )
    )
  );

DROP POLICY IF EXISTS "announcements_admin_all" ON public.announcements;
CREATE POLICY "announcements_admin_all"
  ON public.announcements FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- GALLERY
DROP POLICY IF EXISTS "gallery_public_read_published" ON public.gallery_images;
CREATE POLICY "gallery_public_read_published"
  ON public.gallery_images FOR SELECT TO anon, authenticated
  USING (published = true);

DROP POLICY IF EXISTS "gallery_admin_all" ON public.gallery_images;
CREATE POLICY "gallery_admin_all"
  ON public.gallery_images FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================
-- 6) STORAGE - BUCKET gallery
-- =====================================================
-- ORDEN CRÍTICO:
-- 1) Crear bucket 'gallery' en Storage ANTES de estas políticas.
--    RECOMENDADO: PRIVADO. Si lo haces PÚBLICO, las URLs directas permiten acceso
--    independiente de políticas SELECT - NO protegerá archivos no publicados.
--
-- 2) NO usar getPublicUrl() para bucket privado. Usar createSignedUrl() con expiración corta.

DROP POLICY IF EXISTS "gallery_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "gallery_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "gallery_admin_delete" ON storage.objects;
DROP POLICY IF EXISTS "gallery_read_published" ON storage.objects;

-- Solo administradores pueden escribir
CREATE POLICY "gallery_admin_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'gallery' AND public.is_admin());

CREATE POLICY "gallery_admin_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'gallery' AND public.is_admin())
  WITH CHECK (bucket_id = 'gallery' AND public.is_admin());

CREATE POLICY "gallery_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'gallery' AND public.is_admin());

-- Lectura anónima/autenticada SOLO para archivos de imágenes publicadas
-- NO se llama a is_admin() para anon (evita problemas de permisos EXECUTE)
CREATE POLICY "gallery_read_published"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'gallery'
    AND EXISTS (
      SELECT 1
      FROM public.gallery_images gi
      WHERE gi.storage_path = storage.objects.name
        AND gi.published = true
    )
  );

-- Los administradores pueden leer todos los archivos del bucket si lo necesitan
-- (cubierto por política adicional vía is_admin() - agregar si necesario)
DROP POLICY IF EXISTS "gallery_admin_read_all" ON storage.objects;
CREATE POLICY "gallery_admin_read_all"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'gallery' AND public.is_admin());

-- =====================================================
-- NOTAS DE SEGURIDAD
-- =====================================================
-- - Política "Users can view own profile" CONSERVADA (no duplicada).
-- - Cambios de rol BLOQUEADOS desde cliente (prevent_role_change). Procedimiento administrativo
--   seguro: asignar rol mediante SQL con privilegios adecuados (fuera del frontend). NO usar service_role en cliente.
-- - Campos dni/grade/section/role protegidos por triggers; usuarios normales no pueden modificarlos.
-- - handle_new_user() limita registro público a estudiante/familia.
-- - Para bucket privado, usar URLs firmadas en frontend (NO getPublicUrl()).
-- - Cuenta administradora actual NO afectada por estas políticas/triggers.
