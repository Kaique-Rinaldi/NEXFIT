import { useEffect, useState } from 'react'
import { db, br, today } from '../lib/supabase'
import { useSub, has, Locked } from '../sub'
import Subscription from './Subscription'
import { type Student, status, lastEnd, Tag, Avatar } from '../ui'

type Sess = { student_id: string; started_at: string }
const DAY = 864e5
const daysAgo = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / DAY)

export default function Dashboard({ go }: { go: (id: string) => void }) {
  const [list, setList] = useState<Student[]>()
  const [sess, setSess] = useState<Sess[]>([])
  const [plans, setPlans] = useState(0)
  const [limit, setLimit] = useState(() => Number(localStorage.getItem('nx-idle')) || 7)
  const [error, setError] = useState(false)
  const { sub } = useSub()
  useEffect(() => {
    db.from('students').select('*, student_subscriptions(*)').then(r => r.error ? setError(true) : setList((r.data as Student[]).filter(s => !s.archived_at)))
    db.from('workout_sessions').select('student_id,started_at').eq('status', 'completed').gte('started_at', new Date(Date.now() - 28 * DAY).toISOString()).then(r => r.error ? setError(true) : setSess(r.data as Sess[]))
    db.from('training_plans').select('id', { count: 'exact', head: true }).then(r => setPlans(r.count ?? 0))
  }, [])
  if (error) return <p>Não foi possível carregar o painel. Atualize a página.</p>
  if (!list) return <p>Carregando…</p>
  const live = list.filter(s => ['Ativo', 'Vencendo'].includes(status(s)))
  const count = (...s: string[]) => list.filter(x => s.includes(status(x))).length
  const mine = (id: string, from: number, to: number) => sess.filter(x => x.student_id === id && daysAgo(x.started_at) >= from && daysAgo(x.started_at) < to).length
  const last = new Map<string, string>()
  sess.forEach(x => { const c = last.get(x.student_id); if (!c || x.started_at > c) last.set(x.student_id, x.started_at) })
  const alerts: { id: string; text: string; level: 'hot' | 'warn' }[] = []
  live.forEach(s => {
    const l = last.get(s.id)
    if (!l) alerts.push({ id: s.id, level: 'hot', text: `${s.name} não registrou nenhum treino nos últimos 28 dias.` })
    else if (daysAgo(l) >= limit) alerts.push({ id: s.id, level: 'hot', text: `${s.name} está há ${daysAgo(l)} dias sem treinar.` })
    const recent = mine(s.id, 0, 14), prev = mine(s.id, 14, 28)
    if (prev >= 2 && recent <= prev / 2) alerts.push({ id: s.id, level: 'warn', text: `${s.name} reduziu a frequência: ${recent} treinos nos últimos 14 dias contra ${prev} nos 14 anteriores.` })
  })
  list.forEach(s => {
    if (status(s) === 'Vencendo') { const d = Math.ceil((Date.parse(lastEnd(s)) - Date.parse(today())) / DAY); alerts.push({ id: s.id, level: 'warn', text: `${s.name}: o plano vence ${d <= 0 ? 'hoje' : `em ${d} dia${d > 1 ? 's' : ''}`}.` }) }
    if (status(s) === 'Vencido') alerts.push({ id: s.id, level: 'hot', text: `${s.name}: plano vencido em ${br(lastEnd(s))}.` })
  })
  const week = sess.filter(x => daysAgo(x.started_at) < 7).length
  const engaged = live.filter(s => mine(s.id, 0, 14) > 0).length
  const retention = live.length ? Math.round(engaged / live.length * 100) : 0
  const due = list.filter(x => ['Vencendo', 'Vencido'].includes(status(x))).sort((a, b) => lastEnd(a).localeCompare(lastEnd(b)))
  const bars: [string, string][] = [['Ativo', '#06B6D4'], ['Vencendo', '#f59e0b'], ['Vencido', '#ef4444'], ['Sem plano', '#64748b']]
  return <section>
    <h1>Olá, professor</h1>
    <p className="m mb-4">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' }).format(new Date())}</p>
    <Subscription />
    <div className="kpi" style={{ marginTop: 14 }}>
      {[['Alunos', list.length], ['Ativos', live.length], ['Inativos', count('Vencido', 'Sem plano')], ['Treinos na semana', week],
        ['Treinaram em 14 dias', `${retention}%`], ['Vencem em 7 dias', count('Vencendo')], ['Treinos montados', plans], ['Alertas', alerts.length]]
        .map(([label, n]) => <div key={label}><span className="n">{n}</span><span className="m">{label}</span></div>)}
    </div>
    {has(sub, 'alertas') ? <>
    <div className="row sp" style={{ marginTop: 22 }}><h2 style={{ margin: 0 }}>Alertas</h2>
      <select style={{ width: 'auto' }} value={limit} aria-label="Dias sem treinar" onChange={e => { localStorage.setItem('nx-idle', e.target.value); setLimit(Number(e.target.value)) }}>
        {[3, 5, 7, 10, 14].map(n => <option key={n} value={n}>Avisar após {n} dias</option>)}</select></div>
    {!alerts.length && <p className="m" style={{ marginTop: 10 }}>Nenhum alerta no momento.</p>}
    {alerts.map((a, i) => <button key={i} className="li" style={{ width: '100%', textAlign: 'left', border: 0, borderBottom: '1px solid #222c40', borderRadius: 0, background: 'none', padding: '11px 0' }} onClick={() => go(a.id)}>
      <span><span style={{ color: a.level === 'hot' ? '#fda4af' : '#fcd34d' }}>●</span> {a.text}</span><span className="m">Ver ›</span></button>)}
    </> : <div style={{ marginTop: 22 }}><Locked feature="alertas" /></div>}
    <h2>Situação dos acessos</h2>
    <div className="card">
      <div className="row" style={{ gap: 2, flexWrap: 'nowrap', height: 12 }}>{bars.map(([k, c]) => count(k) ? <div key={k} style={{ flex: count(k), background: c, height: '100%', borderRadius: 4 }} /> : null)}</div>
      <div className="row m" style={{ marginTop: 10 }}>{bars.map(([k, c]) => <span key={k}><span style={{ color: c }}>●</span> {k} {count(k)}</span>)}</div>
    </div>
    <h2>Vencimentos</h2>
    {!due.length && <p className="m">Nenhum vencimento próximo.</p>}
    {due.map(s => <div className="li" key={s.id}>
      <div className="row"><Avatar name={s.name} /><div><b>{s.name}</b><div className="m">Vence em {br(lastEnd(s))}</div></div></div>
      <Tag s={status(s)} /></div>)}
  </section>
}
