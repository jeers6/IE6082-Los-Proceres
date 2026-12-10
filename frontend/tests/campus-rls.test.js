import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { productionSql } from '../supabase/productionSql.js'
import { rollbackSql } from '../supabase/contentSql.js'

const learner = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const family = '00000000-0000-4000-8000-000000000003'
const teacher = '00000000-0000-4000-8000-000000000004'
const admin = '00000000-0000-4000-8000-000000000005'
const group = '00000000-0000-4000-8000-000000000011'
const unrelated = '00000000-0000-4000-8000-000000000012'
const lesson = '00000000-0000-4000-8000-000000000021'
async function as(db, role, owner = '') {
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [owner])
  await db.exec(role === 'anon' ? 'set role anon' : 'set role authenticated')
}
async function rows(db, sql, args = []) { return (await db.query(sql, args)).rows }

test('migraciones institucional y Campus: privacidad, roles, publicación y grupos', async (t) => {
  const db = await PGlite.create()
  t.after(() => db.close())
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to public;
    create function auth.uid() returns uuid language sql stable
      as $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create table public.profiles(id uuid primary key, role text, full_name text, dni text, grade text, section text, created_at timestamptz default now());
    create policy "Users can view own profile" on public.profiles for select to authenticated using (auth.uid() = id);
    create schema storage;
    grant usage on schema storage to anon, authenticated;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant select on storage.objects to anon, authenticated;
    grant insert, update, delete on storage.objects to authenticated;
  `)
  for (const file of ['01_handle_new_user', '02_core_functions', '03_profiles_rls_permissions', '04_news', '05_announcements', '06_gallery_images', '07_storage_gallery']) {
    await db.exec(await readFile(new URL('../supabase/migrations_institucional/' + file + '.sql', import.meta.url), 'utf8'))
  }
  await db.query('insert into auth.users (id) values ($1)', [admin])
  await db.query("insert into profiles (id,role) values ($1,'administrador')", [admin])
  await db.exec("insert into news(title,category,slug) values ('Registro anterior','noticia','fundacion')")
  await assert.rejects(db.exec(productionSql), /Carga incompleta/)
  await db.exec('rollback')
  assert.deepEqual(await rows(db, "select to_regclass('public.school_events') as table_name"), [{ table_name: null }])
  assert.equal((await rows(db, 'select id from auth.users')).length, 1)
  assert.deepEqual(await rows(db, 'select title from public.news'), [{ title: 'Registro anterior' }])
  await db.exec("delete from news where slug='fundacion'")
  await db.exec(productionSql)
  assert.equal((await rows(db, 'select id from public.news')).length, 12)
  assert.equal((await rows(db, 'select id from public.school_events')).length, 2)
  assert.deepEqual(await rows(db, 'select id, role from profiles'), [{ id: admin, role: 'administrador' }])
  await db.exec(rollbackSql)
  await db.exec('create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()')
  await db.query("insert into auth.users values ($1, '{\"role\":\"administrador\"}')", [learner])
  assert.deepEqual(await rows(db, 'select role from profiles where id=$1', [learner]), [{ role: 'estudiante' }])
  await db.query('delete from profiles where id=$1', [learner])
  await db.query("insert into profiles (id,role) values ($1,'estudiante'),($2,'estudiante'),($3,'familia'),($4,'docente')", [learner, other, family, teacher])
  await db.query("insert into class_groups (id,name) values ($1,'A'),($2,'B')", [group, unrelated])
  await db.query('insert into class_memberships values ($1,$2,false),($1,$3,true),($4,$5,false)', [group, learner, teacher, unrelated, other])
  await db.query("insert into class_assignments (id,group_id,title) values ($1,$2,'Actividad')", [lesson, group])
  await db.exec("insert into school_events(title,event_on,published) values ('Público','2026-11-30',true),('Borrador','2026-12-01',false)")
  await db.exec(`
    insert into news(title,category,published) values ('Noticia visible','noticia',true),('Borrador','noticia',false);
    insert into announcements(title,content,audience,published)
    values ('General','Texto','todos',true),('Aviso de familias','Texto','familias',true),('Borrador','Texto','todos',false);
    insert into gallery_images(storage_path,published) values ('visible.webp',true),('privada.webp',false);
    insert into storage.objects values ('gallery','visible.webp'),('gallery','privada.webp');
  `)

  await as(db, 'authenticated', learner)
  await assert.rejects(db.query("update profiles set role='administrador' where id=$1", [learner]), { code: '42501' })
  assert.equal((await rows(db, 'select id from profiles')).length, 1)
  const [subject] = await rows(db, "insert into student_subjects(owner_id,name) values($1,'Matemática') returning id", [learner])
  await assert.rejects(db.query("insert into student_subjects(owner_id,name) values ($1,' matemática ')", [learner]), { code: '23505' })
  const [task] = await rows(db, "insert into student_tasks(owner_id,subject_id,title) values($1,$2,'Práctica') returning id", [learner, subject.id])
  await assert.rejects(db.query("update student_tasks set status='completada' where id=$1", [task.id]), { code: '23514' })
  await db.query("update student_tasks set status='completada', completed_at=now() where id=$1", [task.id])
  await db.query("insert into student_preferences(owner_id,theme) values($1,'oscuro')", [learner])
  assert.equal((await rows(db, 'select * from class_assignments')).length, 0)
  await assert.rejects(db.query('update portal_settings set show_events=false returning id').then((result) => {
    if (result.rows.length === 0) throw Error('RLS')
  }), /RLS/)

  await as(db, 'authenticated', other)
  assert.equal((await rows(db, 'select * from student_tasks')).length, 0)
  assert.equal((await rows(db, 'select * from student_preferences')).length, 0)
  assert.equal((await rows(db, "update student_tasks set title='Cambio' where id=$1 returning id", [task.id])).length, 0)
  await assert.rejects(db.query("insert into student_tasks(owner_id,title) values($1,'Ajena')", [learner]), { code: '42501' })
  await assert.rejects(db.query("insert into student_tasks(owner_id,subject_id,title) values($1,$2,'Materia ajena')", [other, subject.id]), { code: '23503' })

  await as(db, 'authenticated', family)
  assert.deepEqual(await rows(db, 'select title from announcements order by title'), [{ title: 'Aviso de familias' }, { title: 'General' }])
  assert.equal((await rows(db, 'select * from student_tasks')).length, 0)
  await assert.rejects(db.query("insert into student_tasks(owner_id,title) values($1,'Familia')", [family]), { code: '42501' })
  assert.equal((await rows(db, 'select * from class_assignments')).length, 0)

  await as(db, 'authenticated', teacher)
  assert.equal((await rows(db, 'select * from class_groups')).length, 1)
  assert.equal((await rows(db, 'select * from student_tasks')).length, 0)
  assert.equal((await rows(db, 'update class_assignments set published=true where id=$1 returning id', [lesson])).length, 1)
  await assert.rejects(db.query("insert into class_assignments(group_id,title) values($1,'Fuera de grupo')", [unrelated]), { code: '42501' })
  await assert.rejects(db.query('update class_assignments set group_id=$1 where id=$2', [unrelated, lesson]), { code: '42501' })

  await as(db, 'authenticated', learner)
  assert.equal((await rows(db, 'select * from class_assignments')).length, 1)
  await db.query('delete from student_subjects where id=$1', [subject.id])
  assert.equal((await rows(db, 'select subject_id from student_tasks where id=$1', [task.id]))[0].subject_id, null)

  await as(db, 'authenticated', admin)
  assert.equal((await rows(db, 'select id from news')).length, 2)
  assert.equal((await rows(db, 'select name from storage.objects')).length, 2)
  assert.equal((await rows(db, 'select * from student_tasks')).length, 0)
  assert.equal((await rows(db, 'select * from school_events')).length, 2)
  assert.equal((await rows(db, 'update portal_settings set show_events=false returning id')).length, 1)
  await db.query('update class_memberships set can_publish=false where group_id=$1 and profile_id=$2', [group, teacher])
  await as(db, 'authenticated', teacher)
  assert.equal((await rows(db, 'update class_assignments set published=false where id=$1 returning id', [lesson])).length, 0)

  await as(db, 'anon')
  assert.deepEqual(await rows(db, 'select title from news'), [{ title: 'Noticia visible' }])
  assert.deepEqual(await rows(db, 'select title from announcements'), [{ title: 'General' }])
  assert.deepEqual(await rows(db, 'select name from storage.objects'), [{ name: 'visible.webp' }])
  assert.deepEqual(await rows(db, 'select title from school_events'), [{ title: 'Público' }])
  await assert.rejects(db.query('select * from student_tasks'), { code: '42501' })
})
