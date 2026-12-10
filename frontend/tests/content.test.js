import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { importSql, rollbackSql } from '../supabase/contentSql.js'
import { demoAnnouncements, demoOrganizer } from '../src/campus/demo.js'

test('el contenido de demostración ofrece tareas coherentes y avisos segmentados', () => {
  const { student_subjects: subjects, student_tasks: tasks } = demoOrganizer('2026-11-29')
  assert.equal(subjects.length, 10)
  assert.equal(tasks.length, 30)
  assert.equal(tasks.filter(task => task.status === 'completada').length, 12)
  assert.ok(tasks.every(task => subjects.some(subject => subject.id === task.subject_id)))
  assert.equal(demoAnnouncements('todos').data.length, 3)
  assert.equal(demoAnnouncements('familias').data.length, 5)
  assert.equal(demoAnnouncements('docentes').data.length, 5)
  assert.equal(demoAnnouncements('estudiantes').data.length, 6)
})

test('la carga de noticias y eventos conserva colisiones y la reversión conserva ediciones', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create table public.news (
        id uuid primary key default gen_random_uuid(), slug text unique, publish_date date, category text,
        title text, excerpt text, content text, featured boolean, published boolean
      );
      create table public.school_events (
        id uuid primary key, title text, event_on date, description text, location text, published boolean
      );
      insert into public.news (slug, title) values ('fundacion', 'Contenido previo');
    `)
    await db.exec(importSql)
    await db.exec(importSql)
    assert.equal((await db.query('select * from public.news')).rows.length, 12)
    assert.equal((await db.query('select * from public.school_events')).rows.length, 2)
    await db.exec("update public.news set title = 'Edición posterior' where slug = 'bodas-de-oro'")
    await db.exec(rollbackSql)
    assert.deepEqual((await db.query('select title from public.news order by slug')).rows,
      [{ title: 'Edición posterior' }, { title: 'Contenido previo' }])
    assert.equal((await db.query('select * from public.school_events')).rows.length, 0)
  } finally {
    await db.close()
  }
})
