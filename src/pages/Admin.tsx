import { useEffect, useState, type FormEvent } from 'react'
import { db, br } from '../lib/supabase'
import { FEATURES } from '../sub'

type Coach = { id: string; email: string; created_at: string; account_status: string; plan_name: string | null; sub_status: string | null; trial_ends_on: string | null; current_period_end: string | null; students: number; blocked: boolean }
type Plan = { id: string; name: string; student_limit: number; price_cents: number; active: boolean; features?: string[]; trial_days?: number }
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const STATUS = ['trial', 'active', 'past_due', 'canceled']

export default function Admin() {
  const [m, setM] = useState<any>()
  const [coaches, setCoaches] = useState<Coach[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [reqs, setReqs] = useState<any[]>([])
  const [coupons, setCoupons] = useState<any[]>([])
  const [preqs, setPreqs] = useState<any[]>([])
  const [sel, setSel] = useState('')
  const [editPlan, setEditPlan] = useState<Plan | null>(null)
  const [msg, setMsg] = useState('')
  async function load() {
    const [a, b, c, d, r, cp, pq] = await Promise.all([db.rpc('admin_metrics'), db.rpc('admin_coaches'), db.from('saas_plans').select('*').order('name'), db.rpc('admin_logs_list'), db.rpc('admin_requests_list'), db.rpc('admin_coupons_list'), db.rpc('admin_plan_requests_list')])
    if (a.error || b.error || c.error || d.error || r.error || cp.error || pq.error) return setMsg('Acesso negado ou erro ao carregar o painel.')
    setM(a.data); setCoaches(b.data); setPlans(c.data); setLogs(d.data); setReqs(r.data); setCoupons(cp.data); setPreqs(pq.data)
  }
  useEffect(() => { load() }, [])
  const done = (error: any, ok: string) => { setMsg(error ? `Erro: ${error.message}` : ok); if (!error) load() }
  async function setStatus(c: Coach) {
    const next = c.account_status === 'active' ? 'suspended' : 'active'
    if (next === 'suspended' && !confirm(`Suspender ${c.email}? Ele e os alunos dele perdem o acesso.`)) return
    done((await db.rpc('admin_set_status', { pid: c.id, new_status: next })).error, next === 'active' ? 'Conta reativada.' : 'Conta suspensa.')
  }
  async function processDeletion(r: any) {
    if (!confirm(`Anonimizar os dados de ${r.email}? Isso não pode ser desfeito.`)) return
    done((await db.rpc('admin_process_deletion', { rid: r.id })).error, 'Dados anonimizados. Agora remova o usuário em Supabase, Authentication, Users.')
  }
  async function resolveReq(r: any, ok: boolean) { done((await db.rpc('admin_resolve_plan_request', { rid: r.id, approve: ok })).error, ok ? 'Plano alterado. Ajuste o status e o vencimento em Assinatura, se for o caso.' : 'Pedido recusado.') }
  async function addCoupon(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const { error } = await db.rpc('admin_create_coupon', { p_code: v.code, p_days: Number(v.days), p_max: Number(v.max), p_exp: v.exp || null })
    if (!error) form.reset(); done(error, 'Cupom criado.')
  }
  async function saveSub(e: FormEvent<HTMLFormElement>, c: Coach) {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const { error } = await db.rpc('admin_set_subscription', { pid: c.id, p_plan: v.plan || null, p_status: v.status, p_trial: v.trial || (v.status === 'trial' ? new Date(Date.now() + (plans.find(p => p.id === v.plan)?.trial_days ?? 14) * 864e5).toISOString().slice(0, 10) : null), p_period: v.period || null })
    done(error, 'Assinatura atualizada.'); if (!error) setSel('')
  }
  async function savePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const { error } = await db.rpc('admin_upsert_plan', { p_id: editPlan?.id || null, p_name: v.name.trim(), p_limit: Number(v.limit), p_price: Math.round(Number(v.price.replace(',', '.')) * 100), p_active: v.active === 'on', p_features: Object.keys(FEATURES).filter(f => v['f_' + f] === 'on'), p_trial: Number(v.trial) })
    done(error, 'Plano salvo.'); if (!error) setEditPlan(null)
  }
  const kpis = m ? [['Profissionais', m.coaches], ['Alunos', m.students], ['Contas ativas', m.active_accounts], ['Suspensas', m.suspended], ['Em teste', m.trials], ['Assinaturas ativas', m.active_subs], ['Receita recorrente', brl(m.mrr_cents)], ['Cadastros em 30 dias', m.signups_30d]] : []
  return <main className="admin">
    <div className="topbar"><h1>NEXFIT Admin</h1><button onClick={() => db.auth.signOut()}>Sair</button></div>
    {msg && <p role="status" className="card">{msg}</p>}
    <div className="kpi">{kpis.map(([l, n]) => <div key={String(l)}><span className="n">{n}</span><span className="m">{l}</span></div>)}</div>
    <h2>Profissionais</h2>
    {!coaches.length && <p className="m">Nenhum profissional cadastrado.</p>}
    {coaches.map(c => <div className="card stack" key={c.id} style={{ marginBottom: 10 }}>
      <div className="row sp"><div><b>{c.email}</b><div className="m">Desde {br(c.created_at.slice(0, 10))}. {c.students} alunos. Plano: {c.plan_name ?? 'sem plano'}{c.sub_status ? ` (${c.sub_status})` : ''}{c.current_period_end ? `, vence ${br(c.current_period_end)}` : c.trial_ends_on ? `, teste até ${br(c.trial_ends_on)}` : ''}</div></div>
        <span className={`tag ${c.blocked ? 'Vencido' : ''}`}>{c.account_status === 'suspended' ? 'Suspensa' : c.blocked ? 'Assinatura vencida' : 'Ativa'}</span></div>
      <div className="row"><button onClick={() => setStatus(c)}>{c.account_status === 'active' ? 'Suspender conta' : 'Reativar conta'}</button><button onClick={() => setSel(sel === c.id ? '' : c.id)}>Assinatura</button></div>
      {sel === c.id && <form className="stack" onSubmit={e => saveSub(e, c)}>
        <select name="plan" defaultValue="">{<option value="">Sem plano</option>}{plans.map(p => <option key={p.id} value={p.id}>{p.name} ({p.student_limit} alunos)</option>)}</select>
        <select name="status" defaultValue={c.sub_status ?? 'trial'}>{STATUS.map(s => <option key={s}>{s}</option>)}</select>
        <label className="m">Fim do teste<input name="trial" type="date" defaultValue={c.trial_ends_on ?? ''} /></label>
        <label className="m">Fim do período pago<input name="period" type="date" defaultValue={c.current_period_end ?? ''} /></label>
        <button className="pri">Salvar assinatura</button></form>}
    </div>)}
    <h2>Planos comerciais</h2>
    {plans.map(p => <div className="li" key={p.id}><span><b>{p.name}</b><br /><span className="m">{p.student_limit} alunos, {brl(p.price_cents)}/mês{p.active ? '' : ', inativo'}</span></span><button onClick={() => setEditPlan(p)}>Editar</button></div>)}
    <button style={{ marginTop: 10 }} onClick={() => setEditPlan({ id: '', name: '', student_limit: 10, price_cents: 0, active: true } as Plan)}>Novo plano</button>
    {editPlan && <form className="card stack" style={{ marginTop: 10 }} key={editPlan.id} onSubmit={savePlan}>
      <input name="name" placeholder="Nome do plano" defaultValue={editPlan.name} required />
      <input name="limit" type="number" min="1" placeholder="Limite de alunos" defaultValue={editPlan.student_limit} required />
      <input name="price" inputMode="decimal" placeholder="Valor mensal (R$)" defaultValue={(editPlan.price_cents / 100).toFixed(2)} required />
      <label className="row"><input type="checkbox" name="active" defaultChecked={editPlan.active} style={{ width: 'auto' }} /> Plano ativo</label>
      <label className="m">Dias de teste<input name="trial" type="number" min="0" defaultValue={editPlan.trial_days ?? 14} /></label>
      <p className="m">Recursos liberados neste plano:</p>
      {Object.entries(FEATURES).map(([k, n]) => <label className="row" key={k}><input type="checkbox" name={'f_' + k} defaultChecked={editPlan.features?.includes(k)} style={{ width: 'auto' }} /> {n}</label>)}
      <div className="row"><button className="pri">Salvar plano</button><button type="button" onClick={() => setEditPlan(null)}>Cancelar</button></div></form>}
    <h2>Pedidos de mudança de plano</h2>
    {!preqs.length && <p className="m">Nenhum pedido aberto.</p>}
    {preqs.map(r => <div className="li" key={r.id}><span>{r.email}<br /><span className="m">Quer o plano {r.plan_name}</span></span><span className="row"><button onClick={() => resolveReq(r, true)}>Aprovar</button><button onClick={() => resolveReq(r, false)}>Recusar</button></span></div>)}
    <h2>Cupons de teste</h2>
    <form className="card stack" onSubmit={addCoupon}>
      <input name="code" placeholder="Código (ex.: LANCAMENTO)" required />
      <div className="row" style={{ flexWrap: 'nowrap' }}><input name="days" type="number" min="1" placeholder="Dias extras" required /><input name="max" type="number" min="1" placeholder="Limite de usos" defaultValue="1" required /></div>
      <label className="m">Validade (opcional)<input name="exp" type="date" /></label><button className="pri">Criar cupom</button></form>
    {coupons.map(c => <div className="li" key={c.code}><span><b>{c.code}</b><br /><span className="m">+{c.extra_days} dias, {c.uses}/{c.max_uses} usos{c.expires_on ? `, até ${br(c.expires_on)}` : ''}</span></span></div>)}
    <h2>Solicitações de exclusão (LGPD)</h2>
    {!reqs.length && <p className="m">Nenhuma solicitação aberta.</p>}
    {reqs.map(r => <div className="li" key={r.id}><span>{r.email}<br /><span className="m">Pedido em {new Date(r.created_at).toLocaleDateString('pt-BR')}</span></span><button onClick={() => processDeletion(r)}>Anonimizar e concluir</button></div>)}
    <h2>Registro de ações</h2>
    {!logs.length && <p className="m">Nenhuma ação registrada.</p>}
    {logs.map((l, i) => <div className="li" key={i}><span>{l.action}{l.target_email ? ` em ${l.target_email}` : ''}<br /><span className="m">{JSON.stringify(l.details)}</span></span><span className="m">{new Date(l.created_at).toLocaleString('pt-BR')}</span></div>)}
  </main>
}
