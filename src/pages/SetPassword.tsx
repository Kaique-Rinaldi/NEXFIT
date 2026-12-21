import { useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'

export default function SetPassword({ onDone }: { onDone: () => void }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), p = String(f.get('p')), c = String(f.get('c'))
    if (p.length < 8) return setMsg('A senha precisa ter pelo menos 8 caracteres.')
    if (p !== c) return setMsg('As senhas não são iguais.')
    setBusy(true)
    const { error } = await db.auth.updateUser({ password: p })
    setBusy(false)
    if (error) return setMsg('Não foi possível salvar. O link pode ter expirado: peça um novo convite ou use "Esqueci minha senha".')
    history.replaceState(null, '', location.pathname)
    onDone()
  }
  return <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 p-6 pt-20">
    <h1 className="text-3xl font-bold">Crie sua senha</h1>
    <p className="m">Use pelo menos 8 caracteres.</p>
    <input name="p" type="password" placeholder="Nova senha" autoComplete="new-password" required />
    <input name="c" type="password" placeholder="Repita a senha" autoComplete="new-password" required />
    {msg && <p role="alert" className="text-red-300">{msg}</p>}
    <button className="pri big" disabled={busy}>{busy ? 'Salvando…' : 'Salvar senha e entrar'}</button>
  </form>
}
