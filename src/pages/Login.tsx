import { useState, type FormEvent } from 'react'
import { db, LINK_ERROR, SITE_URL } from '../lib/supabase'

export default function Login() {
  const [msg, setMsg] = useState(LINK_ERROR)
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const id = String(f.get('id')).trim(), password = String(f.get('password') ?? '')
    setBusy(true); setMsg('')
    if (forgot) {
      if (!id.includes('@')) { setBusy(false); return setMsg('Para recuperar a senha, informe o e-mail cadastrado.') }
      await db.auth.resetPasswordForEmail(id, { redirectTo: SITE_URL })
      setBusy(false)
      return setMsg('Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.')
    }
    const digits = id.replace(/\D/g, '')
    if (!id.includes('@') && digits.length === 11) {
      const { data, error } = await db.functions.invoke('cpf-login', { body: { cpf: digits, password } })
      if (error || !data?.access_token) { const b = await (error as any)?.context?.json?.().catch(() => null); setMsg(b?.error ?? 'CPF ou senha incorretos.') }
      else await db.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token })
    } else {
      const { error } = await db.auth.signInWithPassword({ email: id, password })
      if (error) setMsg('Não foi possível entrar. Confira e-mail ou CPF e a senha.')
    }
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 p-6 pt-20">
      <h1 className="text-3xl font-bold">Decillion Personal</h1>
      <input name="id" placeholder="E-mail ou CPF" autoComplete="username" required />
      {!forgot && <input name="password" type="password" placeholder="Senha" autoComplete="current-password" required />}
      {msg && <p role="alert" className="text-red-300">{msg}</p>}
      <button className="pri w-full" disabled={busy}>{busy ? 'Aguarde…' : forgot ? 'Enviar link' : 'Entrar'}</button>
      <button type="button" className="w-full" onClick={() => { setForgot(!forgot); setMsg('') }}>{forgot ? 'Voltar ao login' : 'Esqueci minha senha'}</button>
      <p className="m" style={{ textAlign: 'center' }}><a href="#termos">Termos de uso</a> · <a href="#privacidade">Privacidade</a></p>
    </form>
  )
}
