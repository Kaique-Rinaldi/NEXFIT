import { useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    const { error } = await db.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setBusy(false)
    setError(error ? 'Não foi possível entrar. Confira e-mail e senha.' : '')
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 p-6 pt-20">
      <h1 className="text-3xl font-bold">Decillion Personal</h1>
      <input name="email" type="email" placeholder="E-mail" autoComplete="username" required />
      <input name="password" type="password" placeholder="Senha" autoComplete="current-password" required />
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <button className="pri w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  )
}
