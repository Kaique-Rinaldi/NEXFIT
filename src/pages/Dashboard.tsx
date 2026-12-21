import { useEffect, useState } from 'react'
import { db, br, today } from '../lib/supabase'
import { type Student, status, lastEnd, Tag, Avatar } from '../ui'

export default function Dashboard() {
  const [list, setList] = useState<Student[]>()
  const [plans, setPlans] = useState(0)
  const [catalog, setCatalog] = useState(0)
  const [error, setError] = useState(false)
  useEffect(() => {
    db.from('students').select('*, student_subscriptions(*)').then(r => r.error ? setError(true) : setList((r.data as Student[]).filter(s => !s.archived_at)))
    db.from('training_plans').select('id', { count: 'exact', head: true }).then(r => setPlans(r.count ?? 0))
    db.from('catalog_exercises').select('id', { count: 'exact', head: true }).then(r => setCatalog(r.count ?? 0))
  }, [])
  if (error) return <p>Não foi possível carregar o painel. Atualize a página.</p>
  if (!list) return <p>Carregando…</p>
  const count = (...s: string[]) => list.filter(x => s.includes(status(x))).length
  const month = today().slice(0, 7)
  const revenue = list.flatMap(s => s.student_subscriptions).filter(x => x.paid_at?.startsWith(month)).reduce((t, x) => t + Number(x.amount), 0)
  const due = list.filter(x => ['Vencendo', 'Vencido'].includes(status(x))).sort((a, b) => lastEnd(a).localeCompare(lastEnd(b)))
  const bars: [string, string, string][] = [['Ativo', '#06B6D4', 'Ativo'], ['Vencendo', '#f59e0b', 'Vencendo'], ['Vencido', '#ef4444', 'Vencido'], ['Sem plano', '#64748b', 'Sem plano']]
  return <section>
    <h1>Olá, professor</h1>
    <p className="m mb-4">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' }).format(new Date())}</p>
    <div className="kpi">
      {[['Alunos', list.length], ['Ativos', count('Ativo', 'Vencendo')], ['Vencem em 7 dias', count('Vencendo')], ['Vencidos', count('Vencido')],
        ['Treinos montados', plans], ['Exercícios no catálogo', catalog], ['Sem plano', count('Sem plano')], ['Recebido no mês', 'R$ ' + revenue.toFixed(2).replace('.', ',')]]
        .map(([label, n]) => <div key={label}><span className="n">{n}</span><span className="m">{label}</span></div>)}
    </div>
    <h2>Situação dos acessos</h2>
    <div className="card">
      <div className="row" style={{ gap: 2, flexWrap: 'nowrap', height: 12 }}>{bars.map(([k, c]) => count(k) ? <div key={k} style={{ flex: count(k), background: c, height: '100%', borderRadius: 4 }} /> : null)}</div>
      <div className="row m" style={{ marginTop: 10 }}>{bars.map(([k, c]) => <span key={k}><span style={{ color: c }}>●</span> {k} {count(k)}</span>)}</div>
    </div>
    <h2>Vencimentos que pedem atenção</h2>
    {!due.length && <p className="m">Nenhum vencimento próximo.</p>}
    {due.map(s => <div className="li" key={s.id}>
      <div className="row"><Avatar name={s.name} /><div><b>{s.name}</b><div className="m">Vence em {br(lastEnd(s))}</div></div></div>
      <Tag s={status(s)} />
    </div>)}
  </section>
}
