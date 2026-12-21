import { useEffect, useState } from 'react'
import { db } from '../lib/supabase'

export default function Account() {
  const [msg, setMsg] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => { db.from('data_requests').select('id').eq('status', 'open').then(r => setPending((r.data ?? []).length > 0)) }, [])
  async function exportData() {
    const [s, w, b] = await Promise.all([db.from('students').select('*, student_subscriptions(*)'), db.from('workout_sessions').select('*, workout_set_logs(*)'), db.from('body_weight_logs').select('*')])
    if (s.error || w.error || b.error) return setMsg('Não foi possível exportar agora. Tente de novo.')
    const blob = new Blob([JSON.stringify({ exportado_em: new Date().toISOString(), aluno: s.data, treinos_realizados: w.data, peso_corporal: b.data }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'meus-dados-nexfit.json'; a.click(); URL.revokeObjectURL(a.href)
    setMsg('Arquivo gerado. Confira a pasta de downloads.')
  }
  async function requestDelete() {
    if (!confirm('Pedir a exclusão dos seus dados? Sua conta será encerrada e seus dados pessoais anonimizados. Isso não pode ser desfeito.')) return
    const { data } = await db.auth.getUser()
    const { error } = await db.from('data_requests').insert({ user_id: data.user!.id, kind: 'delete' })
    setMsg(error ? 'Não foi possível registrar o pedido.' : 'Pedido registrado. A exclusão será concluída pela equipe.'); if (!error) setPending(true)
  }
  return <section className="stack">
    <h1>Minha conta</h1>
    {msg && <p role="status" className="card">{msg}</p>}
    <div className="card stack"><h3>Meus dados</h3><p className="m">Baixe uma cópia dos seus dados em um arquivo.</p><button onClick={exportData}>Exportar meus dados</button></div>
    <div className="card stack"><h3>Excluir minha conta</h3>
      <p className="m">{pending ? 'Você já tem um pedido de exclusão em andamento.' : 'Seus dados pessoais serão anonimizados e o acesso encerrado.'}</p>
      <button disabled={pending} onClick={requestDelete}>Solicitar exclusão</button></div>
    <p><a href="#termos">Termos de uso</a><br /><a href="#privacidade">Política de privacidade</a></p>
    <button onClick={() => db.auth.signOut()}>Sair</button>
  </section>
}
