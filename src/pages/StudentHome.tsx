import { useEffect, useState } from 'react'
import { db, today, br } from '../lib/supabase'
import { Video, Anim } from '../ui'
import Run from './Run'
import Progress from './Progress'
import Account from './Account'
import InstallHint from '../InstallHint'

type Item = { id: string; position: number; name: string; category: string; instructions: string; video_url: string; sets: number | null; reps: number | null; load_kg: number | null; rest_s: number | null; duration_min: number | null; notes: string }
type Plan = { id: string; name: string; modality: string; training_plan_items: Item[] }
const plain = { display: 'flex', gap: 12, alignItems: 'center', width: '100%', textAlign: 'left', border: 0, background: 'none', padding: 0 } as const

export default function StudentHome() {
  const [me, setMe] = useState<any>()
  const [plans, setPlans] = useState<Plan[]>([])
  const [planId, setPlanId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [tab, setTab] = useState('Treinos')
  const [run, setRun] = useState(false)
  const [flash, setFlash] = useState('')
  const [next, setNext] = useState<string | null>(null)
  useEffect(() => {
    db.from('students').select('id, name, archived_at, student_subscriptions(*)').maybeSingle().then(r => setMe(r.data))
    db.from('training_plans').select('id,name,modality,training_plan_items(*)').order('name').then(r => setPlans((r.data as Plan[]) ?? []))
  }, [])
  useEffect(() => { db.from('appointments').select('starts_at').eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(1).then(r => setNext(r.data?.[0]?.starts_at ?? null)) }, [])
  if (me === undefined) return <p>Carregando…</p>
  if (!me) return <p>Seu cadastro ainda não está ligado a um professor.</p>

  const plan = plans.find(p => p.id === planId)
  if (plan && run) return <Run studentId={me.id} plan={plan} items={[...plan.training_plan_items].sort((a, b) => a.position - b.position)} onExit={ok => { setRun(false); if (ok) { setFlash('Treino concluído! Veja sua evolução na aba Progresso.'); setPlanId(null) } }} />
  if (plan) {
    const items = [...plan.training_plan_items].sort((a, b) => a.position - b.position)
    return <section className="stack">
      <button className="justify-self-start" onClick={() => { setPlanId(null); setOpenId(null) }}>← Meus treinos</button>
      <div><h1>{plan.name}</h1><p className="m">{plan.modality}, {items.length} exercícios. Toque em um exercício para ver o vídeo e as instruções.</p></div>
      <button className="pri big" onClick={() => setRun(true)}>Iniciar treino</button>
      {items.map((x, i) => {
        const open = openId === x.id
        return <div className="card stack" key={x.id}>
          <button style={plain} aria-expanded={open} onClick={() => setOpenId(open ? null : x.id)}>
            <div className="mini"><Anim name={x.name} category={x.category} /></div>
            <div style={{ flex: 1 }}>
              <b>{i + 1}. {x.name}</b>
              <div className="m">{x.duration_min ? `${x.duration_min} minutos` : `${x.sets} séries × ${x.reps} repetições`}{x.load_kg ? `, ${x.load_kg} kg` : ''}{x.rest_s ? `, descanso ${x.rest_s} s` : ''}</div>
            </div>
            <span aria-hidden>{open ? '▲' : '▼'}</span>
          </button>
          {open && <>
            <Video url={x.video_url} name={x.name} category={x.category} />
            <p className="m">{x.instructions}</p>
            {x.notes && <p>Observação do personal: {x.notes}</p>}
          </>}
        </div>
      })}
    </section>
  }

  const subs: any[] = me.student_subscriptions
  const current = me.archived_at ? undefined : subs.filter(s => s.starts_on <= today() && s.ends_on >= today()).sort((a, b) => b.ends_on.localeCompare(a.ends_on))[0]
  const home = <section className="stack">
    {flash && <div className="card" role="status">{flash}</div>}
    <InstallHint />
    {next && <div className="card">Próximo atendimento: <b>{new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(next))}</b></div>}
    <h1>Oi, {me.name.split(' ')[0]}</h1>
    <div className="card">{current
      ? <>Plano {current.plan_name} ativo até {br(current.ends_on)}.<br /><span className="m">Faltam {Math.round((Date.parse(current.ends_on) - Date.parse(today())) / 864e5)} dias.</span></>
      : <>Seu acesso expirou. Fale com seu personal para renovar. Seu histórico continua guardado.</>}</div>
    {current && <>
      <h2>Escolha seu treino</h2>
      {!plans.length && <p className="m">Seu personal ainda não enviou treinos.</p>}
      {plans.map(p => <button key={p.id} className="card" style={{ ...plain, padding: 16, minHeight: 72 }} onClick={() => setPlanId(p.id)}>
        <div style={{ flex: 1 }}><h3>{p.name}</h3><span className="m">{p.modality}, {p.training_plan_items.length} exercícios</span></div>
        <span aria-hidden style={{ fontSize: 22 }}>›</span>
      </button>)}
    </>}
  </section>
  return <>
    {tab === 'Treinos' ? home : tab === 'Conta' ? <Account /> : <section className="stack"><h1>Seu progresso</h1><Progress studentId={me.id} editable /></section>}
    <nav className="tabs">{['Treinos', 'Progresso', 'Conta'].map(t => <button key={t} className={tab === t ? 'pri' : ''} onClick={() => { setTab(t); setPlanId(null); setFlash('') }}>{t}</button>)}</nav>
  </>
}
