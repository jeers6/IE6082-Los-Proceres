const lima = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' })
const label = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', dateStyle: 'full' })
const utc = (date) => new Date(date + 'T12:00:00Z')
export const today = (now = new Date()) => lima.format(now)
export const dayLabel = (date) => label.format(utc(date))
export function shift(date, offset) {
  const value = utc(date)
  value.setUTCDate(value.getUTCDate() + offset)
  return value.toISOString().slice(0, 10)
}
export const monday = (date) => shift(date, -((utc(date).getUTCDay() + 6) % 7))
export function days(date, view) {
  if (view === 'dia') return [date]
  const start = view === 'mes' ? monday(date.slice(0, 7) + '-01') : view === 'semana' ? monday(date) : date
  return Array.from({ length: view === 'mes' ? 42 : 7 }, (_, i) => shift(start, i))
}
export function advance(date, view, direction) {
  if (view !== 'mes') return shift(date, direction * (view === 'dia' ? 1 : 7))
  const value = utc(date.slice(0, 7) + '-01')
  value.setUTCMonth(value.getUTCMonth() + direction)
  return value.toISOString().slice(0, 10)
}
export const statuses = { pendiente: 'Pendiente', en_progreso: 'En progreso', completada: 'Completada' }
export const priorities = { 1: 'Normal', 2: 'Importante', 3: 'Alta' }
export const defaults = { theme: 'claro', accent: 'violeta', landing: 'dia', show_progress: true, show_events: true, weekly_goal: 5 }
export function rank(tasks, date) {
  const pending = tasks.filter((task) => task.status !== 'completada')
  const load = pending.filter((task) => task.due_on === date).length
  function score(task) {
    const due = task.due_on
    const urgency = !due ? 0 : due < date ? 120 : due === date ? 100 + Math.min(load, 5) : due <= shift(date, 2) ? 65 : due <= shift(date, 7) ? 30 : 10
    return urgency + Number(task.priority) * 7 + (task.status === 'en_progreso' ? 3 : 0)
  }
  return pending.sort((a, b) => score(b) - score(a) || (a.due_on || '9999').localeCompare(b.due_on || '9999') || a.title.localeCompare(b.title))
}
export function progress(tasks, date) {
  const start = monday(date)
  const end = shift(start, 6)
  const inWeek = (day) => day && day >= start && day <= end
  const scheduled = tasks.filter((task) => inWeek(task.due_on))
  const finished = scheduled.filter((task) => task.status === 'completada').length
  const completed = tasks.filter((task) => task.completed_at && inWeek(today(new Date(task.completed_at)))).length
  return { completed, finished, count: scheduled.length, percent: scheduled.length ? Math.round(100 * finished / scheduled.length) : 0 }
}
