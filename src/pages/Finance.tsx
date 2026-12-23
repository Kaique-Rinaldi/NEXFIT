import { useEffect, useState, type FormEvent } from 'react'
import { db, today, br } from '../lib/supabase'

type Plan = { id: string; name: string; description: string; price: number; months: number; active: boolean }
type Exp = { id: string; description: string; category: string; amount: number; spent_on: string }
type Pay = { amount: number; paid_at: string; plan_name: string; student_id: string; students: { name: string } | null }
type Stu = { id: string; archived_at: string | null; student_subscriptions: { amount: number; ends_on: string }[] }
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const CATS = ['Espaço e aluguel', 'Equipamentos', 'Marketing', 'Software', 'Impostos e taxas', 'Outros']
const sum = (l: number[]) => l.reduce((a, b) => a + Number(b), 0)
const group = <T,>(l: T[], key: (x: T) => string, val: (x: T) => number) => Object.entries(l.reduce<Record<string, number>>((m, x) => { m[key(x)] = (m[key(x)] ?? 0) + Number(val(x)); return m }, {})).sort((a, b) => b[1] - a[1])

export default function Finance({ uid }: { uid: string }) {
  const [tab, setTab] = useState('Resumo')
  const [pays, setPays] = useState<Pay[]>([])
  const [exps, setExps] = useState<Exp[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [stus, setStus] = useState<Stu[]>([])
  const [msg, setMsg] = useState('')
  const [loaded, setLoaded] = useState(false)
  const since = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5); return d.toISOString().slice(0, 10) })()
  async function load() {
    const [a, b, c, d] = await Promise.all([
      db.from('student_subscriptions').select('amount,paid_at,plan_name,student_id,students(name)').gte('paid_at', since),
      db.from('expenses').select('*').gte('spent_on', since).order('spent_on', { ascending: false }),
      db.from('student_plans').select('*').order('name'),
      db.from('students').select('id,archived_at,student_subscriptions(amount,ends_on)')])
    if (a.error || b.error || c.error || d.error) return setMsg('Erro ao carregar o financeiro.')
    setPays(a.data as unknown as Pay[]); setExps(b.data as Exp[]); setPlans(c.data as Plan[]); setStus(d.data as Stu[]); setLoaded(true)
  }
  useEffect(() => { load() }, [])
  const done = (error: unknown, ok: string) => { setMsg(error ? 'Não foi possível salvar.' : ok); if (!error) load() }
  async function addPlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const price = Number(v.price.replace(',', '.'))
    if (!(price >= 0)) return setMsg('Valor inválido.')
    const { error } = await db.from('student_plans').insert({ personal_id: uid, name: v.name.trim(), description: v.description.trim(), price, months: Number(v.months) })
    if (!error) form.reset(); done(error, 'Plano cadastrado.')
  }
  async function addExp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const amount = Number(v.amount.replace(',', '.'))
    if (!(amount > 0)) return setMsg('Informe um valor maior que zero.')
    const { error } = await db.from('expenses').insert({ personal_id: uid, description: v.description.trim(), category: v.category, amount, spent_on: v.spent_on, notes: v.notes.trim() })
    if (!error) form.reset(); done(error, 'Despesa registrada.')
  }
  if (!loaded) return <p>{msg || 'Carregando…'}</p>

  const month = today().slice(0, 7), t = today()
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); return d.toISOString().slice(0, 7) })
  const recv = (m: string) => sum(pays.filter(p => p.paid_at.startsWith(m)).map(p => p.amount))
  const spent = (m: string) => sum(exps.filter(x => x.spent_on.startsWith(m)).map(x => x.amount))
  const thisPays = pays.filter(p => p.paid_at.startsWith(month))
  const payers = new Set(thisPays.map(p => p.student_id)).size
  let forecast = 0, late = 0, lateN = 0
  stus.filter(s => !s.archived_at && s.student_subscriptions.length).forEach(s => {
    const last = [...s.student_subscriptions].sort((a, b) => b.ends_on.localeCompare(a.ends_on))[0]
    if (last.ends_on >= t && last.ends_on.startsWith(month)) forecast += Number(last.amount)
    if (last.ends_on < t) { late += Number(last.amount); lateN++ }
  })
  const max = Math.max(1, ...months.map(m => Math.max(recv(m), spent(m))))
  return <section className="stack">
    <h1>Financeiro</h1>
    <div className="row">{['Resumo', 'Planos', 'Despesas'].map(x => <button key={x} className={tab === x ? 'on' : ''} onClick={() => { setTab(x); setMsg('') }}>{x}</button>)}</div>
    {msg && <p role="status" className="card">{msg}</p>}
    {tab === 'Resumo' && <>
      <div className="kpi">
        {[['Recebido no mês', brl(recv(month))], ['Previsto até o fim do mês', brl(recv(month) + forecast)], ['Despesas do mês', brl(spent(month))], ['Resultado do mês', brl(recv(month) - spent(month))],
          ['Planos vencidos', `${lateN} (${brl(late)})`], ['Receita média por aluno', payers ? brl(recv(month) / payers) : '-']].map(([l, n]) => <div key={l}><span className="n" style={{ fontSize: 22 }}>{n}</span><span className="m">{l}</span></div>)}
      </div>
      <p className="m">Recebido e despesas vêm dos registros reais. A previsão e os planos vencidos são estimativas com o valor da última cobrança de cada aluno.</p>
      <div className="card"><h3>Últimos 6 meses</h3>
        <div className="bars" style={{ marginTop: 10 }}>{months.map(m => <div key={m}><span style={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'center', height: 90 }}>
          <i style={{ height: `${recv(m) / max * 85}px`, width: 10, background: '#06B6D4', borderRadius: '3px 3px 0 0' }} title={`Recebido ${brl(recv(m))}`} />
          <i style={{ height: `${spent(m) / max * 85}px`, width: 10, background: '#ef4444', borderRadius: '3px 3px 0 0' }} title={`Despesas ${brl(spent(m))}`} /></span>{m.slice(5)}/{m.slice(2, 4)}</div>)}</div>
        <p className="m"><span style={{ color: '#06B6D4' }}>●</span> Recebido <span style={{ color: '#ef4444' }}>●</span> Despesas</p></div>
      <div className="card"><h3>Receita por plano (mês)</h3>{!thisPays.length && <p className="m">Sem pagamentos neste mês.</p>}
        {group(thisPays, p => p.plan_name, p => p.amount).map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{brl(v)}</b></div>)}</div>
      <div className="card"><h3>Receita por aluno (mês)</h3>{!thisPays.length && <p className="m">Sem pagamentos neste mês.</p>}
        {group(thisPays, p => p.students?.name ?? 'Aluno', p => p.amount).slice(0, 8).map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{brl(v)}</b></div>)}</div>
    </>}
    {tab === 'Planos' && <>
      <form className="card stack" onSubmit={addPlan}><h3>Novo plano</h3>
        <input name="name" placeholder="Nome (ex.: Trimestral)" required />
        <input name="description" placeholder="Descrição e condições" />
        <div className="row" style={{ flexWrap: 'nowrap' }}><input name="price" inputMode="decimal" placeholder="Valor (R$)" required /><select name="months" defaultValue="1">{[1, 3, 6, 12].map(n => <option key={n} value={n}>{n} {n > 1 ? 'meses' : 'mês'}</option>)}</select></div>
        <button className="pri">Cadastrar plano</button></form>
      {!plans.length && <p className="m">Nenhum plano cadastrado. Ao registrar um pagamento, você poderá escolher um plano daqui.</p>}
      {plans.map(p => <div className="li" key={p.id}><span><b>{p.name}</b>{p.active ? '' : ' (inativo)'}<br /><span className="m">{brl(p.price)} por {p.months} {p.months > 1 ? 'meses' : 'mês'}{p.description ? `. ${p.description}` : ''}</span></span>
        <button onClick={async () => done((await db.from('student_plans').update({ active: !p.active }).eq('id', p.id)).error, p.active ? 'Plano desativado.' : 'Plano ativado.')}>{p.active ? 'Desativar' : 'Ativar'}</button></div>)}
    </>}
    {tab === 'Despesas' && <>
      <form className="card stack" onSubmit={addExp}><h3>Nova despesa</h3>
        <input name="description" placeholder="Descrição" required />
        <select name="category">{CATS.map(c => <option key={c}>{c}</option>)}</select>
        <div className="row" style={{ flexWrap: 'nowrap' }}><input name="amount" inputMode="decimal" placeholder="Valor (R$)" required /><input name="spent_on" type="date" defaultValue={today()} required /></div>
        <input name="notes" placeholder="Observações" />
        <button className="pri">Registrar despesa</button></form>
      {!exps.length && <p className="m">Nenhuma despesa nos últimos 6 meses.</p>}
      {exps.map(x => <div className="li" key={x.id}><span><b>{x.description}</b><br /><span className="m">{br(x.spent_on)}, {x.category}</span></span>
        <span className="row"><b>{brl(Number(x.amount))}</b><button onClick={async () => { if (confirm('Excluir esta despesa?')) done((await db.from('expenses').delete().eq('id', x.id)).error, 'Despesa excluída.') }}>Excluir</button></span></div>)}
    </>}
  </section>
}
