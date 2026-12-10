import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, days, monday, progress, rank, today } from '../src/campus/model.js'

test('las fechas y semanas respetan el día civil de Lima', () => {
  assert.equal(today(new Date('2026-11-17T03:59:00Z')), '2026-11-16')
  assert.equal(today(new Date('2026-11-17T05:01:00Z')), '2026-11-17')
  assert.equal(monday('2026-11-22'), '2026-11-16')
  assert.deepEqual(days('2026-12-29', 'proximos').slice(-2), ['2027-01-03', '2027-01-04'])
  assert.equal(days('2028-02-25', 'mes').includes('2028-02-29'), true)
  assert.equal(advance('2026-01-31', 'mes', 1), '2026-02-01')
})

test('prioriza vencimientos y prioridad manual y omite completadas', () => {
  const tasks = [
    { title: 'mañana', due_on: '2026-11-18', priority: 3, status: 'en_progreso' },
    { title: 'normal', due_on: '2026-11-17', priority: 1, status: 'pendiente' },
    { title: 'alta', due_on: '2026-11-17', priority: 3, status: 'pendiente' },
    { title: 'vencida', due_on: '2026-11-16', priority: 3, status: 'pendiente' },
    { title: 'completada', due_on: '2026-11-01', priority: 3, status: 'completada' },
  ]
  assert.deepEqual(rank(tasks, '2026-11-17').map((item) => item.title), ['vencida','alta','normal','mañana'])
  assert.equal(tasks[0].title, 'mañana')
})

test('el progreso distingue entregas planificadas de completadas en la semana', () => {
  assert.deepEqual(progress([
    { due_on: '2026-11-17', status: 'pendiente' },
    { due_on: '2026-11-16', status: 'completada', completed_at: '2026-11-16T04:59:00Z' },
    { due_on: null, status: 'completada', completed_at: '2026-11-16T05:00:00Z' },
  ], '2026-11-17'), { completed: 1, finished: 1, count: 2, percent: 50 })
})
