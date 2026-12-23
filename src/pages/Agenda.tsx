import { useEffect, useState, type FormEvent } from 'react'
import { db, today } from '../lib/supabase'

type Ap = { id: string; student_id: string; starts_at: string; ends_at: string; status: 'scheduled' | 'done' | 'missed' | 'cancelled'; students: { name: string } | null }
const ST = { scheduled: 'Agendado', done: 'Concluído', missed: 'Faltou', cancelled: 'Cancelado' }
const tz = 'America/Sao_Paulo'
const hm = (i: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(i))
const dayKey = (i: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(i))
const iso = (d: string, t: string) => `${d}T${t}:00-03:00`  // o Brasil não usa horário de verão desde 2019
const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const monday = (d: string) => addDays(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7))
const label = (d: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(d + 'T12:00:00Z'))

export default function Agenda({ uid }: { uid: string }) {
  const [week, setWeek] = useState(monday(today()))
  const [list, setList] = useState<Ap[]>([])
  const [stus, setStus] = useState<{ id: string; name: string }[]>([])
  const [open, setOpen] = useState(false)
  const [resched, setResched] = useState('')
  const [msg, setMsg] = useState('')
  const load = () => db.from('appointments').select('id,student_id,starts_at,ends_at,status,students(name)').gte('starts_at', iso(week, '00:00')).lt('starts_at', iso(addDays(week, 7), '00:00')).order('starts_at')
    .then(r => r.error ? setMsg('Erro ao carregar a agenda.') : setList(r.data as unknown as Ap[]))
  useEffect(() => { load() }, [week])
  useEffect(() => { db.from('students').select('id,name').is('archived_at', null).order('name').then(r => setStus(r.data ?? [])) }, [])
  const fail = (e: { code?: string } | null, ok: string) => { setMsg(!e ? ok : e.code === '23P01' ? 'Conflito de horário: já existe um atendimento nesse período.' : 'Não foi possível salvar.'); if (!e) load(); return !e }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const n = Number(v.repeat), dur = Number(v.dur), series = n > 1 ? crypto.randomUUID() : null
    const rows = Array.from({ length: n }, (_, i) => { const s = iso(addDays(v.date, 7 * i), v.time); return { personal_id: uid, student_id: v.student, starts_at: s, ends_at: new Date(Date.parse(s) + dur * 60000).toISOString(), series_id: series } })
    const { error } = await db.from('appointments').insert(rows)
    if (fail(error, n > 1 ? `${n} atendimentos agendados.` : 'Atendimento agendado.')) { form.reset(); setOpen(false) }
  }
  async function setStatus(a: Ap, status: Ap['status']) {
    if (status === 'cancelled' && !confirm('Cancelar este atendimento?')) return
    const { error } = await db.from('appointments').update({ status }).eq('id', a.id)
    if (!error && (status === 'done' || status === 'missed'))   // presença do aluno é registrada junto
      await db.from('attendance').upsert({ student_id: a.student_id, day: dayKey(a.starts_at), status: status === 'done' ? 'present' : 'absent' }, { onConflict: 'student_id,day' })
    fail(error, `Marcado como ${ST[status].toLowerCase()}.`)
  }
  async function move(e: FormEvent<HTMLFormElement>, a: Ap) {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const s = iso(v.date, v.time), len = Date.parse(a.ends_at) - Date.parse(a.starts_at)
    const { error } = await db.from('appointments').update({ starts_at: s, ends_at: new Date(Date.parse(s) + len).toISOString() }).eq('id', a.id)
    if (fail(error, 'Atendimento reagendado.')) { setResched(''); if (dayKey(s) < week || dayKey(s) >= addDays(week, 7)) setWeek(monday(dayKey(s))) }
  }
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  return <section className="stack">
    <h1>Agenda</h1>
    <div className="row sp"><button onClick={() => setWeek(addDays(week, -7))}>‹ Anterior</button><button onClick={() => setWeek(monday(today()))}>Hoje</button><button onClick={() => setWeek(addDays(week, 7))}>Próxima ›</button></div>
    <button className="pri big" onClick={() => setOpen(!open)}>{open ? 'Fechar' : 'Novo atendimento'}</button>
    {msg && <p role="status" className="card">{msg}</p>}
    {open && <form className="card stack" onSubmit={create}>
      <select name="student" required defaultValue=""><option value="" disabled>Aluno</option>{stus.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <div className="row" style={{ flexWrap: 'nowrap' }}><input name="date" type="date" defaultValue={today()} required /><input name="time" type="time" defaultValue="08:00" required /></div>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <label className="m" style={{ flex: 1 }}>Duração<select name="dur" defaultValue="60">{[30, 45, 60, 90].map(n => <option key={n} value={n}>{n} min</option>)}</select></label>
        <label className="m" style={{ flex: 1 }}>Repetir toda semana<select name="repeat" defaultValue="1"><option value="1">Não repetir</option>{[4, 8, 12].map(n => <option key={n} value={n}>{n} semanas</option>)}</select></label></div>
      <button className="pri">Agendar</button></form>}
    {days.map(d => { const items = list.filter(a => dayKey(a.starts_at) === d)
      return <div key={d} className="card stack" style={d === today() ? { borderColor: '#3B82F6' } : undefined}>
        <b style={{ textTransform: 'capitalize' }}>{label(d)}{d === today() ? ' (hoje)' : ''}</b>
        {!items.length && <span className="m">Sem atendimentos.</span>}
        {items.map(a => <div key={a.id} className="stack" style={{ borderTop: '1px solid #222c40', paddingTop: 8 }}>
          <div className="row sp"><span><b>{hm(a.starts_at)} às {hm(a.ends_at)}</b> {a.students?.name}</span><span className={`tag ${a.status === 'scheduled' ? 'Vencendo' : a.status === 'done' ? '' : 'Vencido'}`}>{ST[a.status]}</span></div>
          {a.status === 'scheduled' && <div className="row"><button onClick={() => setStatus(a, 'done')}>Concluir</button><button onClick={() => setStatus(a, 'missed')}>Faltou</button><button onClick={() => setResched(resched === a.id ? '' : a.id)}>Reagendar</button><button onClick={() => setStatus(a, 'cancelled')}>Cancelar</button></div>}
          {resched === a.id && <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={e => move(e, a)}><input name="date" type="date" defaultValue={dayKey(a.starts_at)} required /><input name="time" type="time" defaultValue={hm(a.starts_at)} required /><button className="pri">Salvar</button></form>}
        </div>)}
      </div> })}
  </section>
}
