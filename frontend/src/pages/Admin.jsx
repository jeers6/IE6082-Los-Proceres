import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfile } from '../hooks/useProfile'
import { supabase } from '../lib/supabase'
import { AdminEvents, AdminGroups, AdminSettings, AdminSummary } from '../campus/AdminCampus.jsx'
import { galleryCategories, gallerySupport } from '../campus/data.js'
import { coverUrl, usePublications } from '../hooks/usePublications.js'
import ContentFilters from '../campus/ContentFilters.jsx'
import { DangerButton, PrimaryButton } from '../components/Button.jsx'
import { prepareGalleryImage } from '../lib/galleryUpload.js'

const emptyFilter = { text: '', status: '', page: 0 }
const contentPageSize = 10
const ADMIN_PROMOTION_TARGET_ID = '8dc35ed2-e249-4e0b-91a6-6bfb515353f5'

const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'noticias', label: 'Noticias' },
  { id: 'comunicados', label: 'Comunicados' },
  { id: 'galeria', label: 'Galería' },
  { id: 'eventos', label: 'Eventos' },
  { id: 'grupos', label: 'Grupos' },
  { id: 'configuracion', label: 'Configuración' },
]

function getRoleLabel(role) {
  if (role === 'estudiante') return 'Estudiante'
  if (role === 'familia') return 'Familia'
  if (role === 'docente') return 'Docente'
  if (role === 'administrador') return 'Administrador'
  return role || 'Sin especificar'
}

export default function Admin() {
  const { profile } = useProfile()
  const [activeTab, setActiveTab] = useState('resumen')
  const [filters, setFilters] = useState({})
  const gallerySchema = usePublications('gallery_category', 'schema', gallerySupport)

  // Usuarios
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [roleFilter, setRoleFilter] = useState('todos')
  const [userSearch, setUserSearch] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [promotingUser, setPromotingUser] = useState(false)
  const [promotionMessage, setPromotionMessage] = useState('')
  const [promotionError, setPromotionError] = useState('')
  const usersPerPage = 10

  // Noticias
  const [news, setNews] = useState([])
  const [newsLoading, setNewsLoading] = useState(false)
  const [newsError, setNewsError] = useState('')
  const [newsForm, setNewsForm] = useState({
    id: null,
    title: '',
    excerpt: '',
    cover_image_url: '',
    content: '',
    category: 'noticia',
    publish_date: '',
    published: false,
    featured: false,
  })
  const [newsSaving, setNewsSaving] = useState(false)
  const [newsMessage, setNewsMessage] = useState('')

  // Comunicados
  const [announcements, setAnnouncements] = useState([])
  const [annLoading, setAnnLoading] = useState(false)
  const [annError, setAnnError] = useState('')
  const [annForm, setAnnForm] = useState({
    id: null,
    title: '',
    content: '',
    audience: 'todos',
    publish_date: '',
    published: false,
  })
  const [annSaving, setAnnSaving] = useState(false)
  const [annMessage, setAnnMessage] = useState('')

  // Galería
  const [gallery, setGallery] = useState([])
  const [galleryLoading, setGalleryLoading] = useState(false)
  const [galleryError, setGalleryError] = useState('')
  const [galleryForm, setGalleryForm] = useState({
    id: null,
    title: '',
    description: '',
    published: false,
  })
  const [galleryFile, setGalleryFile] = useState(null)
  const [gallerySaving, setGallerySaving] = useState(false)
  const [galleryMessage, setGalleryMessage] = useState('')
  const [galleryUrls, setGalleryUrls] = useState({})

  useEffect(() => {
    let active = true

    async function fetchProfiles() {
      setUsersLoading(true)
      setUsersError('')

      try {
        const accounts = []
        let cursor
        while (active) {
          const query = supabase.from('profiles').select('id, full_name, role, grade, section').order('id').limit(100)
          const { data, error } = await (cursor ? query.gt('id', cursor) : query)
          if (error) throw error
          accounts.push(...data)
          if (data.length < 100) break
          cursor = data.at(-1).id
        }
        if (active) setUsers(accounts.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'es-PE')))
      } catch {
        if (!active) return
        setUsersError('Ocurrió un problema de conexión al cargar los usuarios.')
        setUsers([])
      } finally {
        if (active) {
          setUsersLoading(false)
        }
      }
    }

    fetchProfiles()

    return () => {
      active = false
    }
  }, [])

  const loadNews = async () => {
    setNewsLoading(true)
    setNewsError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('news')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        setNewsError('No se pudo cargar las noticias.')
        setNews([])
      } else {
        setNews(data || [])
      }
    } catch {
      setNewsError('Ocurrió un problema de conexión al cargar las noticias.')
      setNews([])
    } finally {
      setNewsLoading(false)
    }
  }

  const loadAnnouncements = async () => {
    setAnnLoading(true)
    setAnnError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        setAnnError('No se pudo cargar los comunicados.')
        setAnnouncements([])
      } else {
        setAnnouncements(data || [])
      }
    } catch {
      setAnnError('Ocurrió un problema de conexión al cargar los comunicados.')
      setAnnouncements([])
    } finally {
      setAnnLoading(false)
    }
  }

  const loadGallery = async () => {
    setGalleryLoading(true)
    setGalleryError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('gallery_images')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        setGalleryError('No se pudo cargar la galería.')
        setGallery([])
      } else {
        const items = data || []
        setGallery(items)
        const paths = items.map((item) => item.storage_path).filter(Boolean)
        const { data: signed } = paths.length
          ? await supabase.storage.from('gallery').createSignedUrls(paths, 15 * 60)
          : { data: [] }
        const urls = new Map((signed || []).map((item) => [item.path, item.signedUrl]))
        setGalleryUrls(Object.fromEntries(items.map((item) => [item.id, urls.get(item.storage_path)])))
      }
    } catch {
      setGalleryError('Ocurrió un problema de conexión al cargar la galería.')
      setGallery([])
    } finally {
      setGalleryLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'noticias' && news.length === 0 && !newsLoading) {
      loadNews()
    }
    if (activeTab === 'comunicados' && announcements.length === 0 && !annLoading) {
      loadAnnouncements()
    }
    if (activeTab === 'galeria' && gallery.length === 0 && !galleryLoading) {
      loadGallery()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  const filteredUsers = useMemo(() => {
    let result = users

    if (roleFilter !== 'todos') {
      result = result.filter((user) => user.role === roleFilter)
    }

    const q = userSearch.trim().toLowerCase()
    if (q) {
      result = result.filter((user) =>
        (user.full_name || '').toLowerCase().includes(q),
      )
    }

    return result
  }, [users, roleFilter, userSearch])

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / usersPerPage))
  const paginatedUsers = filteredUsers.slice(
    (userPage - 1) * usersPerPage,
    userPage * usersPerPage,
  )

  const promoteTargetToAdmin = async (user) => {
    setPromotionMessage('')
    setPromotionError('')

    if (profile?.role !== 'administrador') {
      setPromotionError('La sesión actual no tiene permisos de administrador.')
      return
    }
    if (user.id !== ADMIN_PROMOTION_TARGET_ID || user.role === 'administrador') {
      setPromotionError('La cuenta seleccionada no coincide con el usuario autorizado para esta acción.')
      return
    }
    if (!window.confirm(`¿Asignar el rol de administrador a ${user.full_name || 'esta cuenta'}? Se aplicará únicamente al UUID ${ADMIN_PROMOTION_TARGET_ID}.`)) {
      return
    }

    setPromotingUser(true)
    try {
      const { error } = await supabase.rpc('admin_set_user_role', {
        target_user_id: ADMIN_PROMOTION_TARGET_ID,
        new_role: 'administrador',
      })
      if (error) throw error

      setUsers((current) => current.map((item) =>
        item.id === ADMIN_PROMOTION_TARGET_ID ? { ...item, role: 'administrador' } : item,
      ))
      setPromotionMessage(`Se asignó el rol de administrador a ${user.full_name || 'la cuenta seleccionada'}.`)
    } catch {
      setPromotionError('No se pudo asignar el rol. La base de datos rechazó la solicitud o la sesión ya no es válida.')
    } finally {
      setPromotingUser(false)
    }
  }

  useEffect(() => {
    setUserPage(1)
  }, [roleFilter, userSearch])

  const resetNewsForm = (message = '') => {
    setNewsForm({
      id: null,
      title: '',
      excerpt: '',
      cover_image_url: '',
      content: '',
      category: 'noticia',
      publish_date: '',
      published: false,
      featured: false,
    })
    setNewsMessage(message)
    setNewsError('')
  }

  const saveNews = async (e) => {
    e.preventDefault()
    setNewsSaving(true)
    setNewsMessage('')
    setNewsError('')

    try {
      const cover = newsForm.cover_image_url.trim()
      if (cover && !coverUrl(cover)) {
        setNewsError('La URL de la imagen debe comenzar con HTTPS.')
        return
      }
      const payload = {
        cover_image_url: cover || null,
        title: newsForm.title.trim(),
        excerpt: newsForm.excerpt?.trim() || null,
        content: newsForm.content?.trim() || null,
        category: newsForm.category,
        publish_date: newsForm.publish_date || null,
        published: newsForm.published,
        featured: newsForm.featured,
      }

      if (!payload.title) {
        setNewsError('El título es obligatorio.')
        setNewsSaving(false)
        return
      }

      if (newsForm.id) {
        const { error: updateError } = await supabase
          .from('news')
          .update(payload)
          .eq('id', newsForm.id)

        if (updateError) {
          setNewsError('No se pudo actualizar la noticia.')
        } else {
          await loadNews()
          resetNewsForm('Noticia actualizada correctamente.')
        }
      } else {
        const { error: insertError } = await supabase
          .from('news')
          .insert([payload])

        if (insertError) {
          setNewsError('No se pudo crear la noticia.')
        } else {
          await loadNews()
          resetNewsForm('Noticia creada correctamente.')
        }
      }
    } catch {
      setNewsError('Ocurrió un problema al guardar la noticia.')
    } finally {
      setNewsSaving(false)
    }
  }

  const editNews = (item) => {
    setNewsForm({
      id: item.id,
      title: item.title || '',
      excerpt: item.excerpt || '',
      cover_image_url: item.cover_image_url || '',
      content: item.content || '',
      category: item.category || 'noticia',
      publish_date: item.publish_date || '',
      published: !!item.published,
      featured: !!item.featured,
    })
    setNewsMessage('')
    setNewsError('')
    setActiveTab('noticias')
  }

  const toggleNewsPublished = async (item) => {
    setNewsMessage('')
    setNewsError('')
    try {
      const { error: updateError } = await supabase
        .from('news')
        .update({ published: !item.published })
        .eq('id', item.id)

      if (updateError) {
        setNewsError('No se pudo cambiar el estado de la noticia.')
      } else {
        setNewsMessage(
          item.published ? 'Noticia despublicada.' : 'Noticia publicada.',
        )
        await loadNews()
      }
    } catch {
      setNewsError('Ocurrió un problema al actualizar el estado.')
    }
  }

  const deleteNews = async (item) => {
    if (!window.confirm('¿Eliminar esta noticia? Esta acción no se puede deshacer.')) {
      return
    }
    setNewsMessage('')
    setNewsError('')
    try {
      const { error: deleteError } = await supabase
        .from('news')
        .delete()
        .eq('id', item.id)

      if (deleteError) {
        setNewsError('No se pudo eliminar la noticia.')
      } else {
        setNewsMessage('Noticia eliminada correctamente.')
        await loadNews()
        if (newsForm.id === item.id) {
          resetNewsForm()
        }
      }
    } catch {
      setNewsError('Ocurrió un problema al eliminar la noticia.')
    }
  }

  const resetAnnForm = (message = '') => {
    setAnnForm({
      id: null,
      title: '',
      content: '',
      audience: 'todos',
      publish_date: '',
      published: false,
    })
    setAnnMessage(message)
    setAnnError('')
  }

  const saveAnnouncement = async (e) => {
    e.preventDefault()
    setAnnSaving(true)
    setAnnMessage('')
    setAnnError('')

    try {
      const payload = {
        title: annForm.title.trim(),
        content: annForm.content.trim(),
        audience: annForm.audience,
        publish_date: annForm.publish_date || null,
        published: annForm.published,
      }

      if (!payload.title || !payload.content) {
        setAnnError('El título y el contenido son obligatorios.')
        setAnnSaving(false)
        return
      }

      if (annForm.id) {
        const { error: updateError } = await supabase
          .from('announcements')
          .update(payload)
          .eq('id', annForm.id)

        if (updateError) {
          setAnnError('No se pudo actualizar el comunicado.')
        } else {
          await loadAnnouncements()
          resetAnnForm('Comunicado actualizado correctamente.')
        }
      } else {
        const { error: insertError } = await supabase
          .from('announcements')
          .insert([payload])

        if (insertError) {
          setAnnError('No se pudo crear el comunicado.')
        } else {
          await loadAnnouncements()
          resetAnnForm('Comunicado creado correctamente.')
        }
      }
    } catch {
      setAnnError('Ocurrió un problema al guardar el comunicado.')
    } finally {
      setAnnSaving(false)
    }
  }

  const editAnnouncement = (item) => {
    setAnnForm({
      id: item.id,
      title: item.title || '',
      content: item.content || '',
      audience: item.audience || 'todos',
      publish_date: item.publish_date || '',
      published: !!item.published,
    })
    setAnnMessage('')
    setAnnError('')
    setActiveTab('comunicados')
  }

  const toggleAnnPublished = async (item) => {
    setAnnMessage('')
    setAnnError('')
    try {
      const { error: updateError } = await supabase
        .from('announcements')
        .update({ published: !item.published })
        .eq('id', item.id)

      if (updateError) {
        setAnnError('No se pudo cambiar el estado del comunicado.')
      } else {
        setAnnMessage(
          item.published ? 'Comunicado despublicado.' : 'Comunicado publicado.',
        )
        await loadAnnouncements()
      }
    } catch {
      setAnnError('Ocurrió un problema al actualizar el estado.')
    }
  }

  const deleteAnnouncement = async (item) => {
    if (!window.confirm('¿Eliminar este comunicado? Esta acción no se puede deshacer.')) {
      return
    }
    setAnnMessage('')
    setAnnError('')
    try {
      const { error: deleteError } = await supabase
        .from('announcements')
        .delete()
        .eq('id', item.id)

      if (deleteError) {
        setAnnError('No se pudo eliminar el comunicado.')
      } else {
        setAnnMessage('Comunicado eliminado correctamente.')
        await loadAnnouncements()
        if (annForm.id === item.id) {
          resetAnnForm()
        }
      }
    } catch {
      setAnnError('Ocurrió un problema al eliminar el comunicado.')
    }
  }

  const resetGalleryForm = () => {
    setGalleryForm({ id: null, title: '', description: '', published: false })
    setGalleryFile(null)
    const fileInput = document.getElementById('gallery-file')
    if (fileInput) fileInput.value = ''
  }

  const saveGalleryImage = async (e) => {
    e.preventDefault()
    setGallerySaving(true)
    setGalleryMessage('')
    setGalleryError('')

    try {
      const metadata = {
        title: galleryForm.title.trim() || null,
        description: galleryForm.description.trim() || null,
        published: galleryForm.published,
        ...(!gallerySchema.loading && !gallerySchema.error ? { category: galleryForm.category || 'general' } : {}),
      }
      if (galleryForm.id) {
        const { error } = await supabase.from('gallery_images').update(metadata).eq('id', galleryForm.id)
        if (error) throw error
        resetGalleryForm()
        await loadGallery()
        setGalleryMessage('Imagen actualizada.')
        return
      }

      if (!galleryFile) {
        setGalleryError('Selecciona una imagen para subir.')
        setGallerySaving(false)
        return
      }

      let image
      try {
        image = await prepareGalleryImage(galleryFile)
      } catch (error) {
        setGalleryError(error.message)
        return
      }
      const storagePath = `gallery/${crypto.randomUUID()}.webp`

      const { error: uploadError } = await supabase.storage
        .from('gallery')
        .upload(storagePath, image, { contentType: image.type })

      if (uploadError) {
        setGalleryError('No se pudo subir la imagen al almacenamiento.')
        setGallerySaving(false)
        return
      }

      const { error: insertError } = await supabase
        .from('gallery_images')
        .insert([
          {
            ...metadata,
            storage_path: storagePath,
            public_url: null,
            mime_type: image.type,
            size_bytes: image.size,
          },
        ])

      if (insertError) {
        const { error: cleanupError } = await supabase.storage.from('gallery').remove([storagePath])
        setGalleryError(cleanupError
          ? 'No se guardó la imagen. Revisa el archivo pendiente en Storage.'
          : 'No se pudo guardar la información de la imagen.')
      } else {
        setGalleryMessage('Imagen subida correctamente.')
        resetGalleryForm()
        await loadGallery()
      }
    } catch {
      setGalleryError('Ocurrió un problema al subir la imagen.')
    } finally {
      setGallerySaving(false)
    }
  }

  const toggleGalleryPublished = async (item) => {
    setGalleryMessage('')
    setGalleryError('')
    try {
      const { error: updateError } = await supabase
        .from('gallery_images')
        .update({ published: !item.published })
        .eq('id', item.id)

      if (updateError) {
        setGalleryError('No se pudo cambiar el estado de la imagen.')
      } else {
        setGalleryMessage(
          item.published ? 'Imagen despublicada.' : 'Imagen publicada.',
        )
        await loadGallery()
      }
    } catch {
      setGalleryError('Ocurrió un problema al actualizar el estado.')
    }
  }

  const deleteGalleryImage = async (item) => {
    if (!window.confirm('¿Eliminar esta imagen? Esta acción no se puede deshacer.')) {
      return
    }
    setGalleryMessage('')
    setGalleryError('')
    try {
      if (item.storage_path) {
        if (item.published) {
          const { error } = await supabase.from('gallery_images').update({ published: false }).eq('id', item.id)
          if (error) throw error
        }
        const { error } = await supabase.storage.from('gallery').remove([item.storage_path])
        if (error) {
          await loadGallery()
          setGalleryError('No se pudo eliminar el archivo. La imagen sigue registrada para reintentar.')
          return
        }
      }
      const { error: deleteError } = await supabase
        .from('gallery_images')
        .delete()
        .eq('id', item.id)

      if (deleteError) {
        await loadGallery()
        setGalleryError('No se pudo eliminar el registro de la imagen. Vuelve a intentarlo.')
      } else {
        setGalleryMessage('Imagen eliminada correctamente.')
        await loadGallery()
      }
    } catch {
      setGalleryError('Ocurrió un problema al eliminar la imagen.')
    }
  }

  const sections = { noticias: news, comunicados: announcements, galeria: gallery }
  const content = sections[activeTab]
  const filter = filters[activeTab] || emptyFilter
  const matching = content?.filter((item) => (item.title || '').toLocaleLowerCase('es').includes(filter.text.trim().toLocaleLowerCase('es'))
    && (!filter.status || item.published === (filter.status === 'published'))) ?? []
  const pages = Math.max(1, Math.ceil(matching.length / contentPageSize))
  const page = Math.min(filter.page, pages - 1)
  const currentContent = matching.slice(page * contentPageSize, (page + 1) * contentPageSize)

  return (
    <div className="page admin-panel campus">
      <section className="section">
        <div className="campus-shell">
          <aside className="campus-sidebar">
          <h2>Administración</h2>
          <nav aria-label="Administración institucional">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                type="button"
                style={{ borderRadius: '6px' }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          </aside>
          <div className="campus-main">
          <header className="campus-banner"><p>I.E. N.º 6082 Los Próceres</p><h1>Gestión institucional</h1><p>{profile?.full_name}</p></header>
          {activeTab === 'resumen' && <AdminSummary />}
          {activeTab === 'eventos' && <AdminEvents />}
          {activeTab === 'grupos' && <AdminGroups users={users} />}
          {activeTab === 'configuracion' && <AdminSettings />}

          {activeTab === 'usuarios' && (
            <section className="section" style={{ paddingTop: '1.5rem' }}>
              <header className="section-header">
                <h2 className="section-header__title">Gestión de usuarios</h2>
                <p className="section-header__subtitle">
                  Listado de usuarios registrados desde public.profiles (solo lectura)
                </p>
              </header>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
                <div>
                  <label htmlFor="role-filter" style={{ marginRight: '0.5rem' }}>
                    Filtrar por rol:
                  </label>
                  <select
                    id="role-filter"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="estudiante">Estudiante</option>
                    <option value="familia">Familia</option>
                    <option value="docente">Docente</option>
                    <option value="administrador">Administrador</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="user-search" style={{ marginRight: '0.5rem' }}>
                    Buscar por nombre:
                  </label>
                  <input
                    id="user-search"
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Nombre completo"
                  />
                </div>
              </div>

              {usersLoading && <p>Cargando usuarios...</p>}
              {usersError && <p role="alert">{usersError}</p>}
              {promotionMessage && <p role="status">{promotionMessage}</p>}
              {promotionError && <p role="alert">{promotionError}</p>}

              {!usersLoading && !usersError && filteredUsers.length === 0 && (
                <p>No hay usuarios para mostrar con los filtros seleccionados.</p>
              )}

              {!usersLoading && !usersError && filteredUsers.length > 0 && (
                <>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>
                            Nombre completo
                          </th>
                          <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>
                            Rol
                          </th>
                          <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>
                            Grado
                          </th>
                          <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>
                            Sección
                          </th>
                          <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedUsers.map((user) => (
                          <tr key={user.id}>
                            <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>
                              {user.full_name || 'Sin nombre registrado'}
                            </td>
                            <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>
                              {getRoleLabel(user.role)}
                            </td>
                            <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>
                              {user.role === 'estudiante' ? user.grade || '-' : '-'}
                            </td>
                            <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>
                              {user.role === 'estudiante' ? user.section || '-' : '-'}
                            </td>
                            <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>
                              {user.id === ADMIN_PROMOTION_TARGET_ID && user.role !== 'administrador' && (
                                <button
                                  className="btn btn--primary"
                                  type="button"
                                  disabled={promotingUser || profile?.role !== 'administrador'}
                                  onClick={() => promoteTargetToAdmin(user)}
                                >
                                  {promotingUser ? 'Asignando…' : 'Asignar administrador'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <p style={{ margin: 0 }}>
                      Mostrando {paginatedUsers.length} de {filteredUsers.length} usuarios
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button
                        className="btn btn--ghost"
                        type="button"
                        disabled={userPage === 1}
                        onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      >
                        Anterior
                      </button>
                      <span>
                        Página {userPage} / {totalUserPages}
                      </span>
                      <button
                        className="btn btn--ghost"
                        type="button"
                        disabled={userPage === totalUserPages}
                        onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          )}

          {activeTab === 'noticias' && (
            <section className="section" style={{ paddingTop: '1.5rem' }}>
              <header className="section-header">
                <h2 className="section-header__title">Gestión de noticias</h2>
                <p className="section-header__subtitle">CRUD para noticias, eventos y comunicados</p>
              </header>

              {newsMessage && <p role="status">{newsMessage}</p>}
              {newsError && <p role="alert">{newsError}</p>}

              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div className="card__body">
                  <h3 className="card__title">{newsForm.id ? 'Editar noticia' : 'Nueva noticia'}</h3>
                  <form onSubmit={saveNews} style={{ display: 'grid', gap: '0.75rem' }}>
                    <div>
                      <label htmlFor="news-title">Título *</label>
                      <input
                        id="news-title"
                        type="text"
                        value={newsForm.title}
                        onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="news-excerpt">Resumen</label>
                      <input
                        id="news-excerpt"
                        type="text"
                        value={newsForm.excerpt}
                        onChange={(e) => setNewsForm({ ...newsForm, excerpt: e.target.value })}
                      />
                    </div>
                    <div>
                      <label htmlFor="news-cover">URL HTTPS de una imagen autorizada</label>
                      <input id="news-cover" type="url" value={newsForm.cover_image_url}
                        onChange={(e) => setNewsForm({ ...newsForm, cover_image_url: e.target.value })} />
                    </div>
                    <div>
                      <label htmlFor="news-content">Contenido</label>
                      <textarea
                        id="news-content"
                        rows={4}
                        value={newsForm.content}
                        onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <div>
                        <label htmlFor="news-category">Categoría</label>
                        <select
                          id="news-category"
                          value={newsForm.category}
                          onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
                        >
                          <option value="noticia">Noticia</option>
                          <option value="evento">Evento</option>
                          <option value="comunicado">Comunicado</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="news-date">Fecha de publicación</label>
                        <input
                          id="news-date"
                          type="date"
                          value={newsForm.publish_date}
                          onChange={(e) => setNewsForm({ ...newsForm, publish_date: e.target.value })}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={newsForm.published}
                          onChange={(e) => setNewsForm({ ...newsForm, published: e.target.checked })}
                        />
                        Publicado
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={newsForm.featured}
                          onChange={(e) => setNewsForm({ ...newsForm, featured: e.target.checked })}
                        />
                        Destacado
                      </label>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <PrimaryButton type="submit" busy={newsSaving}>
                        {newsSaving ? 'Guardando...' : newsForm.id ? 'Actualizar' : 'Crear'}
                      </PrimaryButton>
                      {newsForm.id && (
                        <button className="btn btn--ghost" type="button" onClick={() => resetNewsForm()}>
                          Cancelar edición
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              <ContentFilters filter={filter} page={page} pages={pages} count={matching.length}
                setFilter={(next) => setFilters({ ...filters, [activeTab]: next })} />
              {newsLoading && <p>Cargando noticias...</p>}
              {!newsLoading && matching.length === 0 && <p>No hay noticias para estos filtros.</p>}
              {!newsLoading && matching.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Título</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Categoría</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Fecha</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Estado</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Destacado</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentContent.map((item) => (
                        <tr key={item.id}>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.title}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.category}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.publish_date || '-'}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.published ? 'Publicado' : 'No publicado'}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.featured ? 'Sí' : 'No'}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button className="btn btn--ghost" type="button" onClick={() => editNews(item)}>
                              Editar
                            </button>
                            <button className="btn btn--ghost" type="button" onClick={() => toggleNewsPublished(item)}>
                              {item.published ? 'Despublicar' : 'Publicar'}
                            </button>
                            <DangerButton onClick={() => deleteNews(item)}>Eliminar</DangerButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === 'comunicados' && (
            <section className="section" style={{ paddingTop: '1.5rem' }}>
              <header className="section-header">
                <h2 className="section-header__title">Gestión de comunicados</h2>
                <p className="section-header__subtitle">Comunicados institucionales por destinatario</p>
              </header>

              {annMessage && <p role="status">{annMessage}</p>}
              {annError && <p role="alert">{annError}</p>}

              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div className="card__body">
                  <h3 className="card__title">{annForm.id ? 'Editar comunicado' : 'Nuevo comunicado'}</h3>
                  <form onSubmit={saveAnnouncement} style={{ display: 'grid', gap: '0.75rem' }}>
                    <div>
                      <label htmlFor="ann-title">Título *</label>
                      <input
                        id="ann-title"
                        type="text"
                        value={annForm.title}
                        onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="ann-content">Contenido *</label>
                      <textarea
                        id="ann-content"
                        rows={4}
                        value={annForm.content}
                        onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <div>
                        <label htmlFor="ann-audience">Destinatarios</label>
                        <select
                          id="ann-audience"
                          value={annForm.audience}
                          onChange={(e) => setAnnForm({ ...annForm, audience: e.target.value })}
                        >
                          <option value="todos">Todos</option>
                          <option value="estudiantes">Estudiantes</option>
                          <option value="familias">Familias</option>
                          <option value="docentes">Docentes</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ann-date">Fecha</label>
                        <input
                          id="ann-date"
                          type="date"
                          value={annForm.publish_date}
                          onChange={(e) => setAnnForm({ ...annForm, publish_date: e.target.value })}
                        />
                      </div>
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={annForm.published}
                        onChange={(e) => setAnnForm({ ...annForm, published: e.target.checked })}
                      />
                      Publicado
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <PrimaryButton type="submit" busy={annSaving}>
                        {annSaving ? 'Guardando...' : annForm.id ? 'Actualizar' : 'Crear'}
                      </PrimaryButton>
                      {annForm.id && (
                        <button className="btn btn--ghost" type="button" onClick={() => resetAnnForm()}>
                          Cancelar edición
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              <ContentFilters filter={filter} page={page} pages={pages} count={matching.length}
                setFilter={(next) => setFilters({ ...filters, [activeTab]: next })} />
              {annLoading && <p>Cargando comunicados...</p>}
              {!annLoading && matching.length === 0 && <p>No hay comunicados para estos filtros.</p>}
              {!annLoading && matching.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Título</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Destinatarios</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Fecha</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Estado</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '1px solid #e5e5e5' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentContent.map((item) => (
                        <tr key={item.id}>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.title}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.audience}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.publish_date || '-'}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0' }}>{item.published ? 'Publicado' : 'No publicado'}</td>
                          <td style={{ padding: '0.75rem', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button className="btn btn--ghost" type="button" onClick={() => editAnnouncement(item)}>
                              Editar
                            </button>
                            <button className="btn btn--ghost" type="button" onClick={() => toggleAnnPublished(item)}>
                              {item.published ? 'Despublicar' : 'Publicar'}
                            </button>
                            <DangerButton onClick={() => deleteAnnouncement(item)}>Eliminar</DangerButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === 'galeria' && (
            <section className="section" style={{ paddingTop: '1.5rem' }}>
              <header className="section-header">
                <h2 className="section-header__title">Gestión de galería</h2>
                <p className="section-header__subtitle">Subida de imágenes a Supabase Storage con metadatos</p>
              </header>

              {galleryMessage && <p role="status">{galleryMessage}</p>}
              {galleryError && <p role="alert">{galleryError}</p>}

              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div className="card__body">
                  <h3 className="card__title">{galleryForm.id ? "Editar imagen" : "Subir nueva imagen"}</h3>
                  <form onSubmit={saveGalleryImage} style={{ display: 'grid', gap: '0.75rem' }}>
                    {!galleryForm.id && <div>
                      <label htmlFor="gallery-file">Archivo (JPG, PNG, WebP - máx 5MB) *</label>
                      <input
                        id="gallery-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => setGalleryFile(e.target.files?.[0] || null)}
                        required
                      />
                    </div>}
                    <div>
                      <label htmlFor="gallery-title">Título</label>
                      <input
                        id="gallery-title"
                        type="text"
                        value={galleryForm.title}
                        onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                      />
                    </div>
                    <div>
                      {!gallerySchema.loading && !gallerySchema.error && <label>Categoría<select value={galleryForm.category || 'general'} onChange={(event) => setGalleryForm({ ...galleryForm, category: event.target.value })}>{Object.entries(galleryCategories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>}
                      <label htmlFor="gallery-desc">Descripción</label>
                      <input
                        id="gallery-desc"
                        type="text"
                        value={galleryForm.description}
                        onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })}
                      />
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={galleryForm.published}
                        onChange={(e) => setGalleryForm({ ...galleryForm, published: e.target.checked })}
                      />
                      Publicar
                    </label>
                    <PrimaryButton type="submit" busy={gallerySaving}>
                      {gallerySaving ? 'Guardando…' : galleryForm.id ? 'Guardar cambios' : 'Subir imagen'}
                    </PrimaryButton>
                    {galleryForm.id && <button className="btn btn--ghost" type="button" onClick={resetGalleryForm}>Cancelar edición</button>}
                  </form>
                </div>
              </div>

              <ContentFilters filter={filter} page={page} pages={pages} count={matching.length}
                setFilter={(next) => setFilters({ ...filters, [activeTab]: next })} />
              {galleryLoading && <p>Cargando galería...</p>}
              {!galleryLoading && matching.length === 0 && <p>No hay imágenes para estos filtros.</p>}
              {!galleryLoading && matching.length > 0 && (
                <div className="grid grid--3">
                  {currentContent.map((item) => (
                    <article className="card" key={item.id}>
                      <div className="card__body">
                        {(galleryUrls[item.id] || coverUrl(item.public_url)) && (
                          <img
                            src={galleryUrls[item.id] || coverUrl(item.public_url)}
                            alt={item.title || 'Imagen de galería'} loading="lazy"
                            style={{ width: '100%', height: '200px', objectFit: 'cover', marginBottom: '0.75rem' }}
                          />
                        )}
                        <h3 className="card__title">{item.title || 'Sin título'}</h3>
                        <p className="card__text">{item.description || ''}</p>
                        <p className="card__text" style={{ fontSize: '0.9rem' }}>
                          Estado: {item.published ? 'Publicado' : 'No publicado'}
                        </p>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                          <button className="btn btn--ghost" type="button" onClick={() => {
                            setGalleryForm({ id: item.id, title: item.title ?? '', description: item.description ?? '', published: item.published, category: item.category })
                            document.getElementById('gallery-title')?.focus()
                          }}>
                            Editar
                          </button>
                          <button className="btn btn--ghost" type="button" onClick={() => toggleGalleryPublished(item)}>
                            {item.published ? 'Despublicar' : 'Publicar'}
                          </button>
                          <DangerButton onClick={() => deleteGalleryImage(item)}>Eliminar</DangerButton>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <div style={{ marginTop: '2rem' }}>
            <Link to="/campus" className="btn btn--ghost">
              Volver a Campus Próceres
            </Link>
          </div>
          </div>
        </div>
      </section>
    </div>
  )
}
