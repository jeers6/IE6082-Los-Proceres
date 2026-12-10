begin read only;

select name, to_regclass('public.' || name) as relation
from unnest(array[
  'profiles','news','announcements','gallery_images','student_subjects','student_tasks',
  'student_preferences','school_events','class_groups','class_memberships','class_assignments','portal_settings'
]) as names(name);

select table_name, column_name, data_type from information_schema.columns
where table_schema = 'public'
  and table_name in ('profiles','news','announcements','gallery_images','school_events','portal_settings')
order by table_name, ordinal_position;

select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;

select to_regprocedure('public.get_user_role()') as get_user_role,
       to_regprocedure('public.is_admin()') as is_admin;

select tgname, pg_get_triggerdef(oid) from pg_trigger
where tgrelid = to_regclass('auth.users') and not tgisinternal;

select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'gallery';

select (select count(*) from auth.users) as usuarios_auth,
       (select count(*) from public.profiles) as perfiles,
       (select count(*) from public.profiles p join auth.users u on p.id = u.id where p.role = 'administrador') as administradores_vinculados,
       (select count(*) from public.news) as noticias,
       (select count(*) from public.announcements) as comunicados,
       (select count(*) from public.gallery_images) as imagenes,
       (select count(*) from storage.objects where bucket_id = 'gallery') as archivos_galeria;

commit;
