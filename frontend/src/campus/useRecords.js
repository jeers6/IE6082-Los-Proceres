import { useRef, useState } from 'react'
import { usePublications } from '../hooks/usePublications.js'

export function useRecords(table, query, identity = '') {
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const results = usePublications(table, identity + ':' + revision, query)
  async function mutate(values) {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await values()
      if (result.error) throw result.error
      setNotice({ text: 'Cambios guardados.' })
      setRevision((value) => value + 1)
      return true
    } catch {
      setNotice({ error: true, text: 'No se pudo guardar. Revisa la conexión, los permisos y los datos.' })
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { ...results, mutate, busy, notice }
}

