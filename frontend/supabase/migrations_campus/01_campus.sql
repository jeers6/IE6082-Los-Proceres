-- Aplicar una vez en un entorno revisado, después del esquema institucional.
begin;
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

commit;
