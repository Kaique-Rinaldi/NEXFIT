import { createClient } from '@supabase/supabase-js'
// A chave "anon" é pública; quem protege os dados é o RLS. Nunca use a service_role aqui.
// lidos ANTES de criar o cliente, que apaga o #... da barra de endereço ao processar o link do e-mail
export const ARRIVED_BY_LINK = /type=(invite|recovery)/.test(location.hash)
export const LINK_ERROR = /error_code=|error=access_denied/.test(location.hash)
  ? 'Este link expirou ou já foi usado. Peça um novo convite ao seu personal ou use "Esqueci minha senha".' : ''
// endereço público do app, usado nos links dos e-mails (convite e recuperação de senha)
export const SITE_URL: string = import.meta.env.VITE_SITE_URL || location.origin
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
export const br = (d: string) => d.split('-').reverse().join('/')
