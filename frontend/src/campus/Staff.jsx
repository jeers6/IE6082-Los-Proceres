import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { usePublications } from '../hooks/usePublications.js'
import { Publishing } from './Publishing.jsx'

export default function Staff({ owner }) {
  const groupsQuery = useCallback(() => supabase.from('class_memberships').select('group_id,can_publish,class_groups(name)').eq('profile_id', owner), [owner])
  const model = usePublications('class_memberships', owner, groupsQuery)
  const [selected, setSelected] = useState('')
  const group = model.rows.find((item) => item.group_id === selected) || model.rows[0]

  return <section className="campus-stack"><div className="campus-card campus-filters"><h2>Mis grupos</h2>
    {model.loading && <p role="status">Cargando grupos…</p>}
    {model.error && <p role="alert">No se pudieron consultar los grupos autorizados.</p>}
    {!model.loading && !model.error && !group && <p>Todavía no tienes grupos asignados.</p>}
    {group && <label>Grupo<select value={group.group_id} onChange={(event) => setSelected(event.target.value)}>{model.rows.map((item) => <option key={item.group_id} value={item.group_id}>{item.class_groups?.name || 'Grupo escolar'}</option>)}</select></label>}
  </div>{group && <GroupAssignments key={group.group_id} group={group} />}</section>
}
function GroupAssignments({ group }) {
  const query = useCallback(() => supabase.from('class_assignments').select('*').eq('group_id', group.group_id).order('created_at', { ascending: false }), [group.group_id])
  return <Publishing table="class_assignments" group={group.group_id} query={query} allowed={group.can_publish} />
}
