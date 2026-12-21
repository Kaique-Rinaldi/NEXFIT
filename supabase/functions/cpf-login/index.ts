import { createClient } from 'npm:@supabase/supabase-js@2'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })
const sha = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))).map(b => b.toString(16).padStart(2, '0')).join('')

// O e-mail nunca volta para o navegador. Limite: 5 erros por CPF e 30 por IP a cada 15 minutos.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const { cpf, password } = await req.json().catch(() => ({}))
  const digits = String(cpf ?? '').replace(/\D/g, '')
  if (digits.length !== 11 || !password) return json({ error: 'CPF ou senha incorretos.' }, 401)
  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const h = await sha(digits), ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()
  const count = (col: string, v: string) => admin.from('login_attempts').select('id', { count: 'exact', head: true }).eq(col, v).gte('at', since)
  const [byCpf, byIp] = await Promise.all([count('cpf_hash', h), ip ? count('ip', ip) : Promise.resolve({ count: 0 })])
  if ((byCpf.count ?? 0) >= 5 || (byIp.count ?? 0) >= 30) return json({ error: 'Muitas tentativas. Aguarde 15 minutos e tente de novo.' }, 429)
  const fail = async () => { await admin.from('login_attempts').insert({ cpf_hash: h, ip }); return json({ error: 'CPF ou senha incorretos.' }, 401) }
  const p = await admin.from('profiles').select('email').eq('cpf', digits).maybeSingle()
  const s = p.data ? null : await admin.from('students').select('email').eq('cpf', digits).maybeSingle()
  const email = p.data?.email ?? s?.data?.email
  if (!email) return fail()
  const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!)
  const { data, error } = await anon.auth.signInWithPassword({ email, password })
  if (error || !data.session) return fail()
  await admin.from('login_attempts').delete().eq('cpf_hash', h)
  await admin.from('login_attempts').delete().lt('at', new Date(Date.now() - 24 * 3600 * 1000).toISOString())
  return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token })
})
