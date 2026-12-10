-- Ejecutar en el proyecto existente después del respaldo verificado y de 01-diagnostico.sql.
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

  if (select count(*) from auth.users) <> 2
    or (select count(*) from public.profiles) <> 2
    or (select count(*) from public.profiles p join auth.users u on p.id = u.id where p.role = 'administrador') <> 1
    or (select count(*) from public.news) <> 1
    or (select count(*) from public.announcements) <> 0
    or (select count(*) from public.gallery_images) <> 1
    or (select count(*) from storage.objects where bucket_id = 'gallery') <> 1 then
    raise exception 'Los recuentos no coinciden con el diagnóstico revisado. No se modificó ningún dato';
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

create table public.student_subjects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  unique (owner_id, id)
);
create unique index student_subject_name on public.student_subjects(owner_id, lower(btrim(name)));
create table public.student_tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  due_on date,
  priority smallint not null default 1 check (priority between 1 and 3),
  status text not null default 'pendiente' check (status in ('pendiente','en_progreso','completada')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (owner_id, subject_id) references public.student_subjects(owner_id, id) on delete set null (subject_id),
  check ((status = 'completada') = (completed_at is not null))
);
create index student_task_due on public.student_tasks(owner_id,due_on);
create index student_task_subject on public.student_tasks(owner_id,subject_id);
create table public.student_preferences (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'claro' check (theme in ('claro','oscuro')),
  accent text not null default 'violeta' check (accent in ('violeta','azul')),
  landing text not null default 'dia' check (landing in ('dia','tareas','calendario','semana','materias','progreso','comunidad')),
  show_progress boolean not null default true,
  show_events boolean not null default true,
  weekly_goal smallint not null default 5 check (weekly_goal between 1 and 50)
);

do $$
declare entity text;
begin
  foreach entity in array array['student_subjects','student_tasks','student_preferences'] loop
    execute format('alter table public.%I enable row level security', entity);
    execute format('revoke all on public.%I from public, anon, authenticated', entity);
    execute format('grant select, insert, update, delete on public.%I to authenticated', entity);
    execute format('create policy owner_student on public.%I for all to authenticated using (owner_id = (select auth.uid()) and (select public.get_user_role()) = ''estudiante'') with check (owner_id = (select auth.uid()) and (select public.get_user_role()) = ''estudiante'')', entity);
  end loop;
end $$;

create table public.school_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  location text not null default '' check (length(location) <= 160),
  event_on date not null,
  event_time time,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index school_events_schedule on public.school_events(published,event_on,event_time);
alter table public.school_events enable row level security;
revoke all on public.school_events from public, anon, authenticated;
grant select on public.school_events to anon, authenticated;
grant insert, update, delete on public.school_events to authenticated;
create policy school_event_public on public.school_events for select to anon, authenticated using (published);
create policy school_event_admin on public.school_events for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.class_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 100)
);
create table public.class_memberships (
  group_id uuid not null references public.class_groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  can_publish boolean not null default false,
  primary key (group_id,profile_id)
);
create index class_membership_profile on public.class_memberships(profile_id,group_id);
create table public.class_assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.class_groups(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  due_on date,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index class_assignment_schedule on public.class_assignments(group_id,published,due_on);
alter table public.class_groups enable row level security;
alter table public.class_memberships enable row level security;
alter table public.class_assignments enable row level security;
revoke all on public.class_groups, public.class_memberships, public.class_assignments from public, anon, authenticated;
grant select, insert, delete on public.class_groups, public.class_memberships, public.class_assignments to authenticated;
grant update (name) on public.class_groups to authenticated;
grant update (can_publish) on public.class_memberships to authenticated;
grant update (title, description, due_on, published) on public.class_assignments to authenticated;

create policy group_membership_self on public.class_memberships for select to authenticated
  using (profile_id = (select auth.uid()));
create policy group_membership_admin on public.class_memberships for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy groups_member on public.class_groups for select to authenticated using (
  exists (select 1 from public.class_memberships m where m.group_id = id and m.profile_id = (select auth.uid()))
);
create policy groups_admin on public.class_groups for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy class_assignment_member on public.class_assignments for select to authenticated using (
  (published or (select public.get_user_role()) = 'docente')
  and (select public.get_user_role()) in ('estudiante','docente')
  and exists (select 1 from public.class_memberships m where m.group_id = class_assignments.group_id and m.profile_id = (select auth.uid()))
);
create policy class_assignment_teacher on public.class_assignments for all to authenticated using (
  (select public.get_user_role()) = 'docente'
  and exists (select 1 from public.class_memberships m where m.group_id = class_assignments.group_id and m.profile_id = (select auth.uid()) and m.can_publish)
) with check (
  (select public.get_user_role()) = 'docente'
  and exists (select 1 from public.class_memberships m where m.group_id = class_assignments.group_id and m.profile_id = (select auth.uid()) and m.can_publish)
);
create policy class_assignment_admin on public.class_assignments for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.gallery_images add column category text not null default 'general'
  check (category in ('general','infraestructura','actividades','eventos'));
create table public.portal_settings (
  id smallint primary key check (id = 1),
  show_events boolean not null default true,
  show_announcements boolean not null default true
);
insert into public.portal_settings (id) values (1);
alter table public.portal_settings enable row level security;
revoke all on public.portal_settings from public, anon, authenticated;
grant select on public.portal_settings to anon, authenticated;
grant update (show_events, show_announcements) on public.portal_settings to authenticated;
create policy portal_settings_public on public.portal_settings for select to anon, authenticated using (true);
create policy portal_settings_admin on public.portal_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

set local standard_conforming_strings = on;
create schema if not exists proceres_delivery;
revoke all on schema proceres_delivery from public, anon, authenticated;
create table if not exists proceres_delivery.news_import_v1 (
  id uuid primary key references public.news(id) on delete cascade,
  snapshot jsonb not null
);
alter table proceres_delivery.news_import_v1 enable row level security;
revoke all on proceres_delivery.news_import_v1 from public, anon, authenticated;
create table if not exists proceres_delivery.events_import_v1 (
  id uuid primary key references public.school_events(id) on delete cascade,
  snapshot jsonb not null
);
alter table proceres_delivery.events_import_v1 enable row level security;
revoke all on proceres_delivery.events_import_v1 from public, anon, authenticated;

with added as (
  insert into public.news (id, slug, publish_date, category, title, excerpt, content, featured, published) values
('60820000-0000-4000-8000-000000000001', 'fundacion', '1974-06-11', 'noticia', 'El origen vecinal de Los Próceres', 'La iniciativa de la urbanización se convirtió en el Colegio Nacional 6082.', 'Las familias de la urbanización Los Próceres impulsaron la creación de una escuela para sus hijos y organizaron aportes y actividades para hacerla posible. La Resolución Zonal N.º 1124, del 11 de junio de 1974, creó el Colegio Nacional 6082. La reseña del plantel sitúa también en 1974 el trámite para incorporar el nombre Los Próceres.

Fuente: https://losproceres.edu.pe/nosotros2/', false, true),
('60820000-0000-4000-8000-000000000002', 'coordinacion-ugel', '2022-11-12', 'noticia', 'Coordinación con la UGEL 07 para renovar el plantel', 'Escuelas Bicentenario incluyó a Los Próceres en una reunión sobre cuatro proyectos de Lima Sur.', 'Los equipos del programa y de la UGEL 07 trataron el inventario de bienes de las escuelas beneficiarias. El inventario permitiría distinguir qué materiales podían conservarse o trasladarse a los espacios temporales. La reunión también abordó la continuidad del servicio de alimentación escolar durante el traslado.

Fuente: https://peip-eb.gob.pe/se-coordina-con-ugel-07-ejecucion-de-cuatro-proyectos-de-infraestructura-educativa-en-lima-sur/', false, true),
('60820000-0000-4000-8000-000000000003', 'espacios-temporales', '2023-04-18', 'noticia', 'Acuerdo sobre los espacios temporales de Los Próceres', 'La comunidad educativa acordó usar espacios propuestos por la UGEL 07 durante las obras.', 'Escuelas Bicentenario informó que la escuela utilizaría ambientes temporales para mantener las clases de primaria y secundaria mientras se renovaba el local. El acuerdo permitió avanzar con la implementación de la sede provisional.

Fuente: https://www.gob.pe/institucion/escuelasbicentenario/noticias/747130-se-definen-espacios-temporales-para-proyecto-de-escuela-bicentenario-6082-los-proceres-en-surco', false, true),
('60820000-0000-4000-8000-000000000004', 'escuela-provisional', '2024-03-20', 'noticia', 'Así funcionaron los espacios escolares durante las obras', 'El programa Escuelas Bicentenario mostró los ambientes utilizados por la comunidad durante 2024.', 'El registro audiovisual del proyecto muestra el uso de las aulas temporales mientras avanzaba la construcción del nuevo plantel en Surco. Los espacios provisionales permitieron mantener la actividad escolar durante la intervención. La fecha corresponde a la publicación del registro audiovisual.

Fuente: https://www.youtube.com/watch?v=nTnkhIRtqks', false, true),
('60820000-0000-4000-8000-000000000005', 'programa-metropolitano', '2024-05-29', 'noticia', 'Los Próceres en el programa de renovación de Lima Metropolitana', 'La institución figuró en el anuncio de once escuelas renovadas para nueve distritos.', 'El anuncio de Escuelas Bicentenario explicó el alcance de las obras previstas en Lima Metropolitana y situó a Los Próceres entre las instituciones de Surco. Entre las características del programa estaban los ambientes flexibles para que una misma aula pudiera adaptarse a distintas dinámicas de trabajo.

Fuente: https://peip-eb.gob.pe/ministerio-de-educacion-entregara-11-nuevas-escuelas-bicentenario-en-lima-metropolitana/', false, true),
('60820000-0000-4000-8000-000000000006', 'desfile-surco', '2024-07-12', 'evento', 'Reconocimiento a secundaria en el desfile escolar de Surco', 'La Municipalidad registró a Los Próceres en el tercer puesto del desfile de secundaria.', 'La actividad cívica reunió a delegaciones escolares en la Plaza de Armas de Surco Pueblo por las celebraciones de la Independencia. Los resultados publicados el 12 de julio distinguen los puestos del desfile de los del concurso de escoltas. Los Próceres obtuvo el reconocimiento en la clasificación del desfile de secundaria.

Fuente: https://www.gob.pe/institucion/munisantiagodesurco/noticias/1170900-mas-de-400-escolares-desbordan-civismo-y-patriotismo-en-la-plaza-de-armas-de-surco-pueblo', false, true),
('60820000-0000-4000-8000-000000000007', 'inauguracion-bicentenario', '2024-09-02', 'noticia', 'Los Próceres inauguró su plantel renovado', 'Escuelas Bicentenario entregó la infraestructura de primaria y secundaria en Surco.', 'La renovación reunió aulas, talleres de Educación para el Trabajo, ambientes de arte, laboratorios, biblioteca y losas multiusos. El proyecto incorporó también aulas de innovación con equipamiento digital y una sala de usos múltiples. La inauguración se realizó el 2 de septiembre de 2024.

Fuente: https://www.gob.pe/institucion/escuelasbicentenario/noticias/1013920-inauguramos-la-escuela-bicentenario-6082-los-proceres-para-mas-de-2500-estudiantes-en-surco', true, true),
('60820000-0000-4000-8000-000000000008', 'bodas-de-oro', '2024-11-29', 'evento', 'Los Próceres celebró sus bodas de oro', 'La comunidad conmemoró cincuenta años de historia en la sede renovada.', 'Estudiantes, docentes, personal y familias participaron en la conmemoración, que incluyó actividades artísticas y culturales. La Municipalidad publicó su nota el 29 de noviembre de 2024. El aniversario recuerda la creación del colegio en junio de 1974.

Fuente: https://www.gob.pe/institucion/munisantiagodesurco/noticias/1271381-alcalde-de-surco-participa-en-el-50-aniversario-de-la-escuela-bicentenario-los-proceres', false, true),
('60820000-0000-4000-8000-000000000009', 'apertura-escolar-2026', '2026-03-16', 'evento', 'La comunidad inició el año escolar 2026 en Los Próceres', 'La Municipalidad de Surco acompañó el retorno a clases en el plantel.', 'La jornada de Buen Inicio del Año Escolar reunió a estudiantes y docentes en la sede de Santiago de Surco. La Municipalidad eligió Los Próceres para su actividad de apertura y recordó el origen del colegio en 1974, así como el trabajo de las familias y docentes en la formación escolar.

Fuente: https://www.munisurco.gob.pe/surco-dio-inicio-al-ano-escolar-2026-en-el-colegio-los-proceres/', true, true),
('60820000-0000-4000-8000-000000000010', 'ficha-bicentenario', '2026-08-19', 'noticia', 'Ficha de la renovación de Los Próceres', 'El programa Escuelas Bicentenario documenta la transformación del colegio y su alcance.', 'La ficha ubica el proyecto en el paquete de inversión 4 y presenta recursos para comparar los ambientes antes y después de las obras. También distingue la proyección de beneficiarios a diez años de las cifras de matrícula informadas por otras entidades. La fecha corresponde al corte de inversión indicado en la ficha.

Fuente: https://peip-eb.gob.pe/nuestros_proyectos/ie-6082-los-proceres/', false, true),
('60820000-0000-4000-8000-000000000011', 'prevencion-minsa', '2025-09-22', 'evento', 'Los Próceres acogió una jornada de orientación del Minsa', 'El Ministerio de Salud eligió el plantel para iniciar una semana de prevención.', 'El Ministerio de Salud presentó en Los Próceres la Semana de Prevención del Embarazo Adolescente. La jornada acercó información de salud preventiva a la comunidad educativa del distrito de Surco. El Minsa publicó posteriormente el alcance de la campaña y su contexto nacional.

Fuente: https://www.gob.pe/institucion/minsa/noticias/1250880-la-mejor-proteccion-es-una-buena-decision-minsa-lanza-semana-de-prevencion-de-embarazo-adolescente-en-surco', false, true),
('60820000-0000-4000-8000-000000000012', 'ceremonia-civica-2025', '2025-12-17', 'evento', 'Jornada cívica en Los Próceres', 'El Ministerio de Defensa informó sobre una ceremonia dedicada a los símbolos nacionales.', 'Los Próceres fue una de las sedes de las ceremonias escolares reseñadas por el Ministerio de Defensa en diciembre de 2025. La actividad se centró en el respeto a los símbolos nacionales y la participación cívica desde la escuela. La fecha corresponde a la publicación de la nota ministerial.

Fuente: https://www.gob.pe/institucion/mindef/noticias/1314648-mindef-y-comandantes-generales-de-las-ff-aa-participan-en-ceremonias-patrioticas-en-colegios-de-lima', false, true)
  on conflict do nothing returning *
)
insert into proceres_delivery.news_import_v1 (id, snapshot)
select id, to_jsonb(added) from added
returning id;

lock table public.school_events in share row exclusive mode;
with candidates (id, title, event_on, description, location, published) as (
  values ('60820000-0000-4000-9000-000000000001', 'Inauguración del plantel renovado', '2024-09-02', 'La renovación reunió aulas, talleres de Educación para el Trabajo, ambientes de arte, laboratorios, biblioteca y losas multiusos. El proyecto incorporó también aulas de innovación con equipamiento digital y una sala de usos múltiples. La inauguración se realizó el 2 de septiembre de 2024.

Fuente: https://www.gob.pe/institucion/escuelasbicentenario/noticias/1013920-inauguramos-la-escuela-bicentenario-6082-los-proceres-para-mas-de-2500-estudiantes-en-surco', 'I.E. N.º 6082 Los Próceres, Santiago de Surco', true),
('60820000-0000-4000-9000-000000000002', 'Jornada de inicio del año escolar 2026', '2026-03-16', 'La jornada de Buen Inicio del Año Escolar reunió a estudiantes y docentes en la sede de Santiago de Surco. La Municipalidad eligió Los Próceres para su actividad de apertura y recordó el origen del colegio en 1974, así como el trabajo de las familias y docentes en la formación escolar.

Fuente: https://www.munisurco.gob.pe/surco-dio-inicio-al-ano-escolar-2026-en-el-colegio-los-proceres/', 'I.E. N.º 6082 Los Próceres, Santiago de Surco', true)
), added as (
  insert into public.school_events (id, title, event_on, description, location, published)
  select c.id::uuid, c.title, c.event_on::date, c.description, c.location, c.published
  from candidates c
  where not exists (
    select 1 from public.school_events e
    where e.event_on = c.event_on::date and lower(btrim(e.title)) = lower(btrim(c.title))
  )
  on conflict do nothing returning *
)
insert into proceres_delivery.events_import_v1 (id, snapshot)
select id, to_jsonb(added) from added
returning id;

select id, slug, published from public.news
where slug in ('fundacion', 'coordinacion-ugel', 'espacios-temporales', 'escuela-provisional', 'programa-metropolitano', 'desfile-surco', 'inauguracion-bicentenario', 'bodas-de-oro', 'apertura-escolar-2026', 'ficha-bicentenario', 'prevencion-minsa', 'ceremonia-civica-2025')
order by publish_date desc;
select id, title, event_on, published from public.school_events
where id in ('60820000-0000-4000-9000-000000000001', '60820000-0000-4000-9000-000000000002');

do $$
begin
  if exists (
    select 1 from public.news where id in (
      '60820000-0000-4000-8000-000000000001','60820000-0000-4000-8000-000000000002',
      '60820000-0000-4000-8000-000000000003','60820000-0000-4000-8000-000000000004',
      '60820000-0000-4000-8000-000000000005','60820000-0000-4000-8000-000000000006',
      '60820000-0000-4000-8000-000000000007','60820000-0000-4000-8000-000000000008',
      '60820000-0000-4000-8000-000000000009','60820000-0000-4000-8000-000000000010',
      '60820000-0000-4000-8000-000000000011','60820000-0000-4000-8000-000000000012'
    ) or slug in (
      'fundacion','coordinacion-ugel','espacios-temporales','escuela-provisional',
      'programa-metropolitano','desfile-surco','inauguracion-bicentenario','bodas-de-oro',
      'apertura-escolar-2026','ficha-bicentenario','prevencion-minsa','ceremonia-civica-2025'
    )
  ) then raise exception 'Una noticia ya tiene el ID o slug reservado. No se reemplaza contenido existente'; end if;

  if exists (select 1 from public.school_events where id in (
    '60820000-0000-4000-9000-000000000001','60820000-0000-4000-9000-000000000002'
  )) or exists (
    select 1 from public.school_events where
      (event_on = '2024-09-02' and lower(btrim(title)) = lower(btrim('Inauguración del plantel renovado')))
      or (event_on = '2026-03-16' and lower(btrim(title)) = lower(btrim('Jornada de inicio del año escolar 2026')))
  ) then raise exception 'Un evento ya coincide por UUID, fecha y título. No se reemplaza ningún evento'; end if;
end;
$$;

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
