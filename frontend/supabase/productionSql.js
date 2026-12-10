import { readFileSync } from 'node:fs'
import { importSql } from './contentSql.js'

const migration = readFileSync(new URL('./migrations_campus/01_campus.sql', import.meta.url), 'utf8')

function transactionBody(sql) {
  const body = sql.match(/^\s*(?:--[^\n]*\n)*\s*begin;\s*([\s\S]*?)\s*commit;\s*$/i)
  if (!body) throw new Error('El archivo debe contener una única transacción.')
  return body[1]
}

export const productionSql = `-- Ejecutar en el proyecto existente después del respaldo verificado y de 01-diagnostico.sql.
begin;
set local lock_timeout = '5s';

do $$
begin
  if to_regclass('auth.users') is null or to_regclass('public.profiles') is null
    or to_regclass('public.news') is null or to_regclass('public.announcements') is null
    or to_regclass('public.gallery_images') is null
    or to_regprocedure('public.is_admin()') is null or to_regprocedure('public.get_user_role()') is null then
    raise exception 'El esquema institucional requerido no está completo';
  end if;

  if exists (
    select 1 from unnest(array['student_subjects', 'student_tasks', 'student_preferences',
      'school_events', 'class_groups', 'class_memberships', 'class_assignments', 'portal_settings']) as names(name)
    where to_regclass('public.' || name) is not null
  ) or exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'gallery_images' and column_name = 'category'
  ) then
    raise exception 'Campus completo o parcial ya presente. Detén la ejecución y revisa el esquema';
  end if;

  if not exists (
    select 1 from public.profiles p join auth.users u on p.id = u.id where p.role = 'administrador'
  ) then
    raise exception 'El proyecto no tiene una cuenta administradora vinculada';
  end if;
end;
$$;

${transactionBody(migration)}

${transactionBody(importSql)}

do $$
begin
  if (select count(*) from proceres_delivery.news_import_v1) <> 12
    or (select count(*) from proceres_delivery.events_import_v1) <> 2 then
    raise exception 'Carga incompleta o colisión con datos previos. Se revierte todo el lote';
  end if;
end;
$$;
notify pgrst, 'reload schema';
commit;
`
