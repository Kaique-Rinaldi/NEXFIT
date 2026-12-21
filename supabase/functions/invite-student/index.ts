import { createClient } from 'npm:@supabase/supabase-js@2'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = Deno.env.get('SUPABASE_URL')!
  const { student_id, redirect_to } = await req.json().catch(() => ({}))
  if (!student_id) return json({ error: 'Aluno não informado.' }, 400)
  // lê o aluno COM a identidade de quem chamou: o RLS só deixa o professor dono enxergá-lo
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: s } = await asUser.from('students').select('id,email,user_id,archived_at').eq('id', student_id).maybeSingle()
  if (!s) return json({ error: 'Aluno não encontrado.' }, 404)
  if (s.user_id) return json({ error: 'Este aluno já tem acesso.' }, 409)
  if (s.archived_at) return json({ error: 'Reative o aluno antes de convidar.' }, 409)
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { error } = await admin.auth.admin.inviteUserByEmail(s.email, { redirectTo: redirect_to })
  if (error) return json({ error: error.message }, 400)
  return json({ ok: true })
})
