import { OutlineButton } from '../components/Button.jsx'

export default function ContentFilters({ filter, setFilter, page, pages, count }) {
  return <div className="campus-card campus-stack">
    <div className="campus-filters">
      <label>Buscar por título<input type="search" value={filter.text} onChange={(event) => setFilter({ ...filter, text: event.target.value, page: 0 })} /></label>
      <label>Estado<select value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value, page: 0 })}>
        <option value="">Todos</option><option value="published">Publicado</option><option value="draft">Borrador</option>
      </select></label>
    </div>
    <div className="campus-actions">
      <span aria-live="polite">{count} {count === 1 ? 'resultado' : 'resultados'}</span>
      {pages > 1 && <><OutlineButton disabled={page === 0} onClick={() => setFilter({ ...filter, page: page - 1 })}>Anterior</OutlineButton>
        <span>Página {page + 1} de {pages}</span>
        <OutlineButton disabled={page + 1 === pages} onClick={() => setFilter({ ...filter, page: page + 1 })}>Siguiente</OutlineButton></>}
    </div>
  </div>
}
