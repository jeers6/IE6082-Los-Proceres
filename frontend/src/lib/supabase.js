import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const offlineDemo = import.meta.env.VITE_CAMPUS_DEMO === 'true' && (!supabaseUrl || !supabaseKey)

export const supabase = createClient(offlineDemo ? 'https://campus-demo.invalid' : supabaseUrl, offlineDemo ? 'local-demo' : supabaseKey, {
  ...(offlineDemo && { global: { fetch: () => Promise.reject(new Error('Demostración sin conexión')) } }),
  auth: {
    // Necesario para que el retorno de Google OAuth procese la sesión en la URL.
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
})
