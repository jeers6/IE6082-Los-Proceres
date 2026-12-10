begin read only;

select (select count(*) from auth.users) as usuarios_auth,
       (select count(*) from public.profiles) as perfiles,
       (select count(*) from public.profiles p join auth.users u on p.id = u.id where p.role = 'administrador') as administradores_vinculados,
       (select count(*) from public.announcements) as comunicados,
       (select count(*) from public.gallery_images) as imagenes,
       (select count(*) from storage.objects where bucket_id = 'gallery') as archivos_galeria;

select n.slug, n.publish_date, n.published
from proceres_delivery.news_import_v1 i join public.news n on n.id = i.id
order by n.publish_date desc;

select e.title, e.event_on, e.published
from proceres_delivery.events_import_v1 i join public.school_events e on e.id = i.id
order by e.event_on;

select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'gallery';

commit;
