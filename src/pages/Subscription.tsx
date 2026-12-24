import { useEffect, useState, type FormEvent } from 'react'
import { db, br } from '../lib/supabase'
import { useSub, FEATURES } from '../sub'

type PlanRow = { id: string; name: string; student_limit: number; price_cents: number; features: string[] }
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function Subscription() {
  const { sub, reload } = useSub()
  const [plans, setPlans] = useState<PlanRow[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    db.from('saas_plans').select('id,name,student_limit,price_cents,features').eq('active', true).order('price_cents').then(r => setPlans(r.data ?? []))
    db.from('plan_requests').select('plan_id').eq('status', 'open').then(r => setPending(r.data?.[0]?.plan_id ?? null))
  }, [])
  const info = sub.status === 'trial' ? `Período de teste${sub.trial_ends_on ? ` até ${br(sub.trial_ends_on)}` : ''}` : sub.status === 'active' ? `Ativa${sub.period_end ? ` até ${br(sub.period_end)}` : ''}` : sub.status ?? 'Sem assinatura cadastrada'
  const pct = sub.student_limit ? Math.min(100, sub.students / sub.student_limit * 100) : 0
  async function request(id: string) {
    const { data } = await db.auth.getUser()
    const { error } = await db.from('plan_requests').insert({ profile_id: data.user!.id, plan_id: id })
    setMsg(error ? 'Não foi possível enviar o pedido.' : 'Pedido enviado. A Decillion vai confirmar a mudança.'); if (!error) setPending(id)
  }
  async function coupon(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, code = String(new FormData(form).get('code'))
    const { data, error } = await db.rpc('redeem_coupon', { p_code: code })
    setMsg(error ? error.message : String(data)); if (!error) { form.reset(); reload() }
  }
  return <div className="card stack">
    <div className="row sp"><div><h3>Minha assinatura: {sub.plan ?? 'sem plano'}</h3><p className="m">{info}</p></div><button onClick={() => setOpen(!open)}>{open ? 'Fechar' : 'Detalhes'}</button></div>
    {sub.student_limit && <div><div className="prog"><div style={{ width: `${pct}%` }} /></div><p className="m">{sub.students} de {sub.student_limit} alunos ativos</p></div>}
    {open && <>
      <p className="m">Incluído no seu plano: {Object.keys(FEATURES).filter(f => sub.features.includes(f)).map(f => FEATURES[f]).join(', ') || 'gestão de alunos, treinos básicos, biblioteca e app do aluno'}.</p>
      {plans.map(p => <div className="li" key={p.id}><span><b>{p.name}</b>{p.name === sub.plan ? ' (atual)' : ''}<br /><span className="m">{brl(p.price_cents)}/mês, até {p.student_limit} alunos{p.features.length ? `, ${p.features.length} recursos extras` : ''}</span></span>
        {p.name !== sub.plan && <button disabled={!!pending} onClick={() => request(p.id)}>{pending === p.id ? 'Pedido enviado' : 'Solicitar'}</button>}</div>)}
      <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={coupon}><input name="code" placeholder="Tenho um cupom" style={{ textTransform: 'uppercase' }} required /><button>Aplicar</button></form>
    </>}
    {msg && <p role="status">{msg}</p>}
  </div>
}
