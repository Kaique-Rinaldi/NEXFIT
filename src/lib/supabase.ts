import { createClient } from '@supabase/supabase-js'
// A chave "anon" é pública; quem protege os dados é o RLS. Nunca use a service_role aqui.
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
export const br = (d: string) => d.split('-').reverse().join('/')
