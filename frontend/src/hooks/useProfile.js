import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useProfile() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let request = 0
    let timer

    async function load() {
      const current = ++request
      setLoading(true)
      setError('')

      const { data: authData, error: authError } = await supabase.auth.getUser()

      if (!active || current !== request) return

      if (authError || !authData.user) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      setUser(authData.user)

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, dni, role, grade, section')
        .eq('id', authData.user.id)
        .single()

      if (!active || current !== request) return

      if (profileError) {
        setError('No se pudo cargar el perfil.')
        setProfile(null)
      } else {
        setProfile(data)
      }

      setLoading(false)
    }

    load()

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return
      ++request
      clearTimeout(timer)
      if (!session) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }
      timer = setTimeout(load, 0)
    })

    return () => {
      active = false
      clearTimeout(timer)
      listener.subscription.unsubscribe()
    }
  }, [])

  return { user, profile, loading, error }
}
