import { useEffect, useState, type FormEvent } from 'react'
import { db, today } from '../lib/supabase'

type Plan = { id: string; name: string; description: string; price: number; months: number; active: boolean }
type Pay = { amount: number; paid_at: string; plan_name: string; student_id: string; students: { name: string } | null }
type Stu = { id: string; archived_at: string | null; student_subscriptions: { amount: number; ends_on: string }[] }
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const sum = (l: number[]) => l.reduce((a, b) => a + Number(b), 0)
const group = <T,>(l: T[], key: (x: T) => string, val: (x: T) => number) => Object.entries(l.reduce<Record<string, number>>((m, x) => { m[key(x)] = (m[key(x)] ?? 0) + Number(val(x)); return m }, {})).sort((a, b) => b[1] - a[1])

export default function Finance({ uid }: { uid: string }) {
  const [tab, setTab] = useState('Resumo')
  const [pays, setPays] = useState<Pay[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [stus, setStus] = useState<Stu[]>([])
  const [editing, setEditing] = useState<Plan | null>(null)
  const [msg, setMsg] = useState('')
  const [loaded, setLoaded] = useState(false)
  const since = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5); return d.toISOString().slice(0, 10) })()
  async function load() {
    const [a, c, d] = await Promise.all([
      db.from('student_subscriptions').select('amount,paid_at,plan_name,student_id,students(name)').gte('paid_at', since),
      db.from('student_plans').select('*').order('name'),
      db.from('students').select('id,archived_at,student_subscriptions(amount,ends_on)')])
    if (a.error || c.error || d.error) return setMsg('Erro ao carregar o financeiro.')
    setPays(a.data as unknown as Pay[]); setPlans(c.data as Plan[]); setStus(d.data as Stu[]); setLoaded(true)
  }
  useEffect(() => { load() }, [])
  async function savePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const price = Number(v.price.replace(',', '.'))
    if (!(price >= 0)) return setMsg('Valor inválido.')
    const row = { name: v.name.trim(), description: v.description.trim(), price, months: Number(v.months) }
    const { error } = editing ? await db.from('student_plans').update(row).eq('id', editing.id) : await db.from('student_plans').insert({ ...row, personal_id: uid })
    if (error) return setMsg('Não foi possível salvar o plano.')
    form.reset(); setEditing(null); setMsg(editing ? 'Plano atualizado.' : 'Plano cadastrado.'); load()
  }
  async function removePlan(p: Plan) {
    if (!confirm(`Excluir o plano ${p.name}?`)) return
    const { error } = await db.from('student_plans').delete().eq('id', p.id)
    setMsg(error ? (error.code === '23503' ? 'Este plano já foi usado em pagamentos. Desative-o em vez de excluir.' : 'Não foi possível excluir.') : 'Plano excluído.'); if (!error) load()
  }
  if (!loaded) return <p>{msg || 'Carregando…'}</p>

  const month = today().slice(0, 7), t = today()
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); return d.toISOString().slice(0, 7) })
  const recv = (m: string) => sum(pays.filter(p => p.paid_at.startsWith(m)).map(p => p.amount))
  const thisPays = pays.filter(p => p.paid_at.startsWith(month))
  const payers = new Set(thisPays.map(p => p.student_id)).size
  let forecast = 0, late = 0, lateN = 0
  stus.filter(s => !s.archived_at && s.student_subscriptions.length).forEach(s => {
    const last = [...s.student_subscriptions].sort((a, b) => b.ends_on.localeCompare(a.ends_on))[0]
    if (last.ends_on >= t && last.ends_on.startsWith(month)) forecast += Number(last.amount)
    if (last.ends_on < t) { late += Number(last.amount); lateN++ }
  })
  const max = Math.max(1, ...months.map(recv))
  return <section className="stack">
    <h1>Financeiro</h1>
    <div className="row">{['Resumo', 'Planos'].map(x => <button key={x} className={tab === x ? 'on' : ''} onClick={() => { setTab(x); setMsg('') }}>{x}</button>)}</div>
    {msg && <p role="status" className="card">{msg}</p>}
    {tab === 'Resumo' && <>
      <div className="kpi">
        {[['Recebido no mês', brl(recv(month))], ['Previsto até o fim do mês', brl(recv(month) + forecast)], ['Alunos que pagaram', payers], ['Receita média por aluno', payers ? brl(recv(month) / payers) : '-'],
          ['Planos vencidos', lateN], ['Valor dos vencidos', brl(late)]].map(([l, n]) => <div key={l}><span className="n" style={{ fontSize: 22 }}>{n}</span><span className="m">{l}</span></div>)}
      </div>
      <p className="m">Recebido vem dos pagamentos registrados. Previsto e vencidos são estimativas com o valor da última cobrança de cada aluno.</p>
      <div className="card"><h3>Recebido nos últimos 6 meses</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginTop: 12 }}>
          {months.map(m => <div key={m} className="m" style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>
            <div style={{ color: '#fff', fontSize: 10, minHeight: 14 }}>{recv(m) ? Math.round(recv(m)) : ''}</div>
            <div style={{ height: Math.max(3, recv(m) / max * 64), width: '70%', margin: '2px auto 4px', background: 'linear-gradient(#06B6D4,#3B82F6)', borderRadius: '4px 4px 0 0' }} />
            {m.slice(5)}/{m.slice(2, 4)}</div>)}
        </div></div>
      <div className="card"><h3>Receita por plano (mês)</h3>{!thisPays.length && <p className="m">Sem pagamentos neste mês.</p>}
        {group(thisPays, p => p.plan_name, p => p.amount).map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{brl(v)}</b></div>)}</div>
      <div className="card"><h3>Receita por aluno (mês)</h3>{!thisPays.length && <p className="m">Sem pagamentos neste mês.</p>}
        {group(thisPays, p => p.students?.name ?? 'Aluno', p => p.amount).slice(0, 8).map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{brl(v)}</b></div>)}</div>
    </>}
    {tab === 'Planos' && <>
      <form className="card stack" key={editing?.id ?? 'new'} onSubmit={savePlan}><h3>{editing ? 'Editar plano' : 'Novo plano'}</h3>
        <input name="name" placeholder="Nome (ex.: Trimestral)" defaultValue={editing?.name} required />
        <input name="description" placeholder="Descrição e condições" defaultValue={editing?.description} />
        <div className="row" style={{ flexWrap: 'nowrap' }}><input name="price" inputMode="decimal" placeholder="Valor (R$)" defaultValue={editing?.price} required />
          <select name="months" defaultValue={editing?.months ?? 1}>{[1, 3, 6, 12].map(n => <option key={n} value={n}>{n} {n > 1 ? 'meses' : 'mês'}</option>)}</select></div>
        <button className="pri">{editing ? 'Salvar alterações' : 'Cadastrar plano'}</button>
        {editing && <button type="button" onClick={() => setEditing(null)}>Cancelar</button>}</form>
      {!plans.length && <p className="m">Nenhum plano cadastrado.</p>}
      {plans.map(p => <div className="card stack" key={p.id}><div><b>{p.name}</b>{p.active ? '' : ' (inativo)'}<br /><span className="m">{brl(p.price)} por {p.months} {p.months > 1 ? 'meses' : 'mês'}{p.description ? `. ${p.description}` : ''}</span></div>
        <div className="row"><button onClick={() => { setEditing(p); scrollTo(0, 0) }}>Editar</button>
          <button onClick={async () => { const { error } = await db.from('student_plans').update({ active: !p.active }).eq('id', p.id); setMsg(error ? 'Não foi possível atualizar.' : p.active ? 'Plano desativado.' : 'Plano ativado.'); load() }}>{p.active ? 'Desativar' : 'Ativar'}</button>
          <button onClick={() => removePlan(p)}>Excluir</button></div></div>)}
    </>}
  </section>
}
