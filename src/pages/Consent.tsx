import { useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'
import { TERMS_VERSION } from './Legal'

export default function Consent({ onDone }: { onDone: () => void }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true)
    const { data } = await db.auth.getUser()
    const uid = data.user?.id
    const { error } = uid ? await db.from('consents').insert(['termos', 'privacidade'].map(doc => ({ user_id: uid, doc, version: TERMS_VERSION }))) : { error: true }
    setBusy(false)
    error ? setMsg('Não foi possível registrar o aceite. Tente de novo.') : onDone()
  }
  return <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 p-6 pt-16">
    <h1 className="text-3xl font-bold">Antes de continuar</h1>
    <p className="m">Para usar o NEXFIT, leia e aceite os documentos abaixo.</p>
    <p><a href="#termos" target="_blank" rel="noreferrer">Termos de uso</a><br /><a href="#privacidade" target="_blank" rel="noreferrer">Política de privacidade</a></p>
    <label className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><input type="checkbox" required style={{ width: 22, height: 22, marginTop: 2 }} /> Li e aceito os Termos de uso e a Política de privacidade.</label>
    {msg && <p role="alert" className="text-red-300">{msg}</p>}
    <button className="pri big" disabled={busy}>Aceitar e continuar</button>
    <button type="button" className="w-full" onClick={() => db.auth.signOut()}>Sair</button>
  </form>
}
