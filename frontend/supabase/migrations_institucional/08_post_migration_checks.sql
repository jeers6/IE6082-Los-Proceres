-- ============================================================
-- 08 - VERIFICACIONES POSTERIORES (SOLO LECTURA)
-- ============================================================
-- Ejecutar después de 01-07.
-- No crea, no altera y no elimina objetos.
--
-- Las pruebas funcionales con cambios de rol/escritura están al final,
-- COMENTADAS y dentro de BEGIN/ROLLBACK, para ejecutarlas manualmente
-- con autorización explícita.
-- ============================================================

-- ------------------------------------------------------------
-- 1) Existencia y columnas mínimas esperadas por el frontend
-- ------------------------------------------------------------
do $$
declare
  v_missing text;
  v_table text;
  v_expected text[];
  r record;
begin
  for r in
    select *
    from (values
      ('profiles', array[
        'id','full_name','dni','role','grade','section','created_at'
      ]),
      ('news', array[
        'id','title','slug','excerpt','content','category','cover_image_url',
        'published','featured','publish_date','author_id','created_at','updated_at'
      ]),
      ('announcements', array[
        'id','title','content','audience','published','publish_date',
        'author_id','created_at','updated_at'
      ]),
      ('gallery_images', array[
        'id','title','description','storage_path','public_url','mime_type',
        'size_bytes','published','uploaded_by','created_at','updated_at'
      ])
    ) as t(table_name, expected_columns)
  loop
    v_table := r.table_name;
    v_expected := r.expected_columns;

    if to_regclass('public.' || v_table) is null then
      raise exception 'FALLO: no existe la tabla public.%', v_table;
    end if;

    select string_agg(u.col, ', ' order by u.col)
      into v_missing
    from unnest(v_expected) as u(col)
    where not exists (
      select 1
      from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = v_table
        and c.column_name = u.col
    );

    if v_missing is not null then
      raise exception 'FALLO: faltan columnas en public.%: %', v_table, v_missing;
    end if;
  end loop;

  raise notice 'OK: tablas y columnas mínimas compatibles con el frontend.';
end;
$$;

-- ------------------------------------------------------------
-- 2) RLS activado
-- ------------------------------------------------------------
select relname as table_name,
       relrowsecurity as rls_enabled,
       relforcerowsecurity as rls_forced
from pg_class rel
join pg_namespace nsp on nsp.oid = rel.relnamespace
where nsp.nspname = 'public'
  and rel.relname in ('profiles','news','announcements','gallery_images')
order by relname;

-- ------------------------------------------------------------
-- 3) Políticas esperadas
-- ------------------------------------------------------------
select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles','news','announcements','gallery_images')
order by tablename, policyname;

-- Deben existir, como mínimo:
--   profiles:       Users can view own profile,
--                   profiles_admin_select_all,
--                   profiles_update_self_limited
--   news:           news_public_read_published, news_admin_all
--   announcements:  announcements_read_by_audience, announcements_admin_all
--   gallery_images: gallery_public_read_published, gallery_admin_all

-- ------------------------------------------------------------
-- 4) Funciones y search_path
-- ------------------------------------------------------------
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

-- Esperado:
--   handle_new_user, is_admin, get_user_role, protect_profile_fields
--   y admin_set_user_role: SECURITY DEFINER con search_path vacío/controlado.
--   set_updated_at: SECURITY INVOKER (prosecdef = false) con search_path vacío.
--   handle_new_user NO debe tener EXECUTE para anon/authenticated/PUBLIC.

-- ------------------------------------------------------------
-- 5) Trigger de autenticación intacto
-- ------------------------------------------------------------
select n.nspname as schema_name,
       c.relname as table_name,
       t.tgname as trigger_name,
       pg_get_triggerdef(t.oid) as definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'auth'
  and c.relname = 'users'
  and not t.tgisinternal
order by t.tgname;

-- Debe seguir existiendo exactamente on_auth_user_created.
-- No debería haber triggers duplicados sobre auth.users.

-- ------------------------------------------------------------
-- 6) Triggers de updated_at
-- ------------------------------------------------------------
select n.nspname as schema_name,
       c.relname as table_name,
       t.tgname as trigger_name
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('news','announcements','gallery_images','profiles')
  and not t.tgisinternal
order by c.relname, t.tgname;

-- ------------------------------------------------------------
-- 7) Permisos de perfiles y tablas nuevas
-- ------------------------------------------------------------
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles','news','announcements','gallery_images')
order by table_name, grantee, privilege_type;

select grantee, privilege_type, column_name
from information_schema.role_column_grants
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type, column_name;

-- Esperado:
--   profiles: anon sin privilegios; authenticated SELECT + UPDATE(full_name).
--   news/announcements/gallery_images:
--     anon solo SELECT;
--     authenticated SELECT + INSERT/UPDATE/DELETE.
--   Las escrituras quedan limitadas por RLS a administradores.

-- ------------------------------------------------------------
-- 8) Estado de datos (no debe haber cambios)
-- ------------------------------------------------------------
select count(*) as total_profiles from public.profiles;
select role, count(*) as cantidad
from public.profiles
group by role
order by role;

-- Debe seguir existiendo al menos un administrador.

-- ------------------------------------------------------------
-- 9) Bucket y políticas de Storage
-- ------------------------------------------------------------
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'gallery';

select policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

-- Esperado:
--   bucket gallery: public = false.
--   Políticas: gallery_admin_insert, gallery_admin_update,
--              gallery_admin_delete, gallery_admin_read_all,
--              gallery_read_published.
--   Revisar que no existan otras políticas permisivas antiguas.

-- ============================================================
-- 10) PRUEBAS FUNCIONALES OPCIONALES
-- ============================================================
-- ADVERTENCIA:
--   Estas pruebas escriben datos de forma temporal y luego hacen ROLLBACK.
--   Ejecutar solo con autorización, en una transacción, y verificar que
--   termine en ROLLBACK. Reemplazar los UUID por los reales.
--
-- begin;
--
-- -- IDs reales
-- select id as admin_id from public.profiles where role = 'administrador' limit 1;
-- select id as student_id from public.profiles where role = 'estudiante' limit 1;
--
-- -- 10.1 Anónimo: solo debe ver contenido publicado.
-- set local role anon;
-- select count(*) from public.news;
-- select count(*) from public.announcements;
-- select count(*) from public.gallery_images;
-- reset role;
--
-- -- 10.2 Estudiante: solo su perfil y comunicados de todos/estudiantes.
-- select set_config(
--   'request.jwt.claims',
--   json_build_object('sub', '<STUDENT_UUID>', 'role', 'authenticated')::text,
--   true
-- );
-- set local role authenticated;
-- select count(*) from public.profiles;        -- esperado: 1
-- select audience, count(*) from public.announcements group by audience;
-- select count(*) from public.news;
-- reset role;
--
-- -- 10.3 Administrador: puede ver todos los perfiles y escribir contenido.
-- select set_config(
--   'request.jwt.claims',
--   json_build_object('sub', '<ADMIN_UUID>', 'role', 'authenticated')::text,
--   true
-- );
-- set local role authenticated;
-- select count(*) from public.profiles;        -- esperado: total actual
-- insert into public.news (title, category, published)
-- values ('PRUEBA TEMPORAL - no publicar', 'noticia', false);
-- update public.news set title = 'PRUEBA TEMPORAL 2'
--  where title = 'PRUEBA TEMPORAL - no publicar';
-- delete from public.news where title = 'PRUEBA TEMPORAL 2';
-- reset role;
--
-- rollback;
--
-- -- 10.4 Estudiante NO puede cambiar su rol (probar por separado).
-- begin;
-- select set_config(
--   'request.jwt.claims',
--   json_build_object('sub', '<STUDENT_UUID>', 'role', 'authenticated')::text,
--   true
-- );
-- set local role authenticated;
-- update public.profiles set role = 'administrador'
--  where id = '<STUDENT_UUID>';  -- debe fallar por privilegios de columna
-- rollback;
