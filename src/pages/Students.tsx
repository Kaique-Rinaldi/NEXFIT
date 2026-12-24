import { useEffect, useState, type FormEvent } from 'react'
import { db, today, br, SITE_URL } from '../lib/supabase'
import Progress from './Progress'
import { useSub, has, Locked } from '../sub'
import Assessments from './Assessments'
import Attendance from './Attendance'
import { type Student, status, lastEnd, Tag, Avatar } from '../ui'

export default function Students({ uid, focus, onFocusUsed }: { uid: string; focus?: string; onFocusUsed?: () => void }) {
  const [list, setList] = useState<Student[]>([])
  const [view, setView] = useState('list') // 'list', 'new' ou id do aluno
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('Todos')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [edit, setEdit] = useState(false)
  const { sub } = useSub()
  const [plans, setPlans] = useState<{ id: string; name: string; price: number; months: number }[]>([])
  async function load() {
    const { data, error } = await db.from('students').select('*, student_subscriptions(*)').order('name')
    if (error) setMsg('Erro ao carregar alunos.')
    else setList(data as Student[])
  }
  useEffect(() => { load(); db.from('student_plans').select('id,name,price,months').eq('active', true).order('name').then(r => setPlans(r.data ?? [])) }, [])
  useEffect(() => { if (focus && list.some(s => s.id === focus)) { setView(focus); onFocusUsed?.() } }, [focus, list])
  const open = (v: string) => { setView(v); setMsg(''); scrollTo(0, 0) }

  async function submit(e: FormEvent<HTMLFormElement>, table: string, extra: object) {
    e.preventDefault()
    const form = e.currentTarget
    const values: Record<string, unknown> = Object.fromEntries(new FormData(form))
    if (table === 'student_subscriptions') { if (!values.plan_id) delete values.plan_id; if (!values.method) delete values.method }
    if (table === 'students') {
      values.cpf = String(values.cpf).replace(/\D/g, '')
      values.email = String(values.email).trim().toLowerCase()
      if (String(values.cpf).length !== 11) return setMsg('O CPF precisa ter 11 números.')
    } else if (String(values.ends_on) < String(values.starts_on)) return setMsg('O vencimento deve ser depois do início.')
    setBusy(true)
    const { error } = await db.from(table).insert({ ...values, ...extra })
    setBusy(false)
    if (error) return setMsg(error.code === '23505' ? 'E-mail ou CPF já cadastrado.' : `Não salvou: ${error.message}`)
    form.reset()
    await load()
    if (table === 'students') setView('list')
    setMsg(table === 'students' ? 'Aluno cadastrado.' : 'Pagamento registrado.')
  }

  function pickPlan(e: React.ChangeEvent<HTMLSelectElement>) {
    const p = plans.find(x => x.id === e.target.value), f = e.target.form!
    if (!p) return
    const el = (n: string) => f.elements.namedItem(n) as HTMLInputElement
    el('plan_name').value = p.name; el('amount').value = String(p.price)
    const d = new Date(el('starts_on').value + 'T12:00:00'); d.setMonth(d.getMonth() + p.months); el('ends_on').value = d.toISOString().slice(0, 10)
  }
  async function invite(s: Student) {
    setBusy(true); setMsg('')
    const { data, error } = await db.functions.invoke('invite-student', { body: { student_id: s.id, redirect_to: SITE_URL } })
    setBusy(false)
    if (error) { const b = await (error as any).context?.json?.().catch(() => null); return setMsg(b?.error ?? 'Não foi possível enviar o convite.') }
    setMsg(data?.ok ? `Convite enviado para ${s.email}.` : 'Não foi possível enviar o convite.')
  }
  async function archive(s: Student, on: boolean) {
    if (on && !confirm(`Arquivar ${s.name}? O acesso do aluno será bloqueado e o histórico continua guardado.`)) return
    const { error } = await db.from('students').update({ archived_at: on ? new Date().toISOString() : null }).eq('id', s.id)
    if (error) return setMsg('Não foi possível atualizar o aluno.')
    await load(); setMsg(on ? 'Aluno arquivado.' : 'Aluno reativado.')
    if (on) open('list')
  }
  async function saveEdit(e: FormEvent<HTMLFormElement>, s: Student) {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>, cpf = v.cpf.replace(/\D/g, '')
    if (cpf.length !== 11) return setMsg('O CPF precisa ter 11 números.')
    const { error } = await db.from('students').update({ name: v.name.trim(), phone: v.phone.trim(), cpf }).eq('id', s.id)
    if (error) return setMsg(error.code === '23505' ? 'Este CPF já está cadastrado.' : 'Não foi possível salvar.')
    setEdit(false); setMsg('Dados atualizados.'); load()
  }

  const student = list.find(s => s.id === view)
  if (view === 'new') return <section className="stack">
    <button className="justify-self-start" onClick={() => open('list')}>Voltar</button>
    <h1>Cadastrar aluno</h1>
    <form className="card stack" onSubmit={e => submit(e, 'students', { personal_id: uid })}>
      <input name="name" placeholder="Nome" required />
      <input name="email" type="email" placeholder="E-mail" required />
      <input name="phone" type="tel" placeholder="Celular com DDD" minLength={10} required />
      <input name="cpf" inputMode="numeric" placeholder="CPF" required />
      <button className="pri big" disabled={busy}>Salvar aluno</button>
    </form>
    <p role="status">{msg}</p>
  </section>

  if (student) return <section className="stack">
    <button className="justify-self-start" onClick={() => open('list')}>Voltar</button>
    <div className="row sp"><h1>{student.name}</h1><Tag s={status(student)} /></div>
    <div className="card"><h3>Dados pessoais</h3><p className="m">{student.email}<br />{student.phone}<br />CPF: {student.cpf}</p><a className="wa" href={`https://wa.me/55${student.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">Conversar no WhatsApp</a></div>
    <div className="card stack">
      <div className="row sp"><h3>Acesso ao app</h3><span className={`tag ${student.user_id ? '' : 'Vencendo'}`}>{student.user_id ? 'Conta criada' : 'Convite pendente'}</span></div>
      {msg && <p role="status">{msg}</p>}
      {!student.user_id && <button className="pri" disabled={busy} onClick={() => invite(student)}>Enviar convite por e-mail</button>}
      <button onClick={() => setEdit(!edit)}>{edit ? 'Cancelar edição' : 'Editar dados'}</button>
      {edit && <form className="stack" onSubmit={e => saveEdit(e, student)}>
        <input name="name" defaultValue={student.name} required />
        <input name="phone" defaultValue={student.phone} minLength={10} required />
        <input name="cpf" defaultValue={student.cpf} inputMode="numeric" required />
        <button className="pri">Salvar dados</button></form>}
      <button onClick={() => archive(student, !student.archived_at)}>{student.archived_at ? 'Reativar aluno' : 'Arquivar aluno'}</button>
    </div>
    <form className="card stack" onSubmit={e => submit(e, 'student_subscriptions', { student_id: student.id })}>
      <h3>Registrar pagamento</h3>
      <label className="m">Plano cadastrado<select name="plan_id" defaultValue="" onChange={pickPlan}><option value="">Personalizado</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name} (R$ {p.price}, {p.months} {p.months > 1 ? 'meses' : 'mês'})</option>)}</select></label>
      <label className="m">Nome do plano<input name="plan_name" defaultValue="Mensal" required /></label>
      <label className="m">Forma de pagamento<select name="method" defaultValue=""><option value="">Não informada</option><option value="pix">Pix</option><option value="dinheiro">Dinheiro</option><option value="cartao">Cartão</option><option value="transferencia">Transferência</option><option value="outro">Outro</option></select></label>
      <label className="m">Valor (R$)<input name="amount" type="number" step="0.01" min="0" required /></label>
      <label className="m">Data do pagamento<input name="paid_at" type="date" defaultValue={today()} required /></label>
      <label className="m">Início<input name="starts_on" type="date" defaultValue={today()} required /></label>
      <label className="m">Vencimento<input name="ends_on" type="date" required /></label>
      <button className="pri big" disabled={busy}>Confirmar pagamento</button>
    </form>
    <h2>Presença</h2>{has(sub, 'presenca') ? <Attendance studentId={student.id} /> : <Locked feature="presenca" />}
    <h2>Avaliação física</h2>{has(sub, 'avaliacoes') ? <Assessments studentId={student.id} /> : <Locked feature="avaliacoes" />}
    <h2>Progresso do aluno</h2><Progress studentId={student.id} />
    <h2>Histórico de renovações</h2>
    {!student.student_subscriptions.length && <p className="m">Nenhum pagamento registrado.</p>}
    {student.student_subscriptions.map(x => <div className="li" key={x.id}><span>{x.plan_name}<br /><span className="m">{br(x.starts_on)} a {br(x.ends_on)}</span></span><b>R$ {Number(x.amount).toFixed(2)}</b></div>)}
  </section>

  const shown = list.filter(s => s.name.toLowerCase().includes(q.toLowerCase()) && (filter === 'Arquivados' ? !!s.archived_at : !s.archived_at && (filter === 'Todos' || status(s) === filter)))
  return <section className="stack">
    <h1>Alunos</h1>
    <button className="pri big" onClick={() => open('new')}>Cadastrar aluno</button>
    <input placeholder="Buscar por nome" value={q} onChange={e => setQ(e.target.value)} />
    <div className="row">{['Todos', 'Ativo', 'Vencendo', 'Vencido', 'Sem plano', 'Arquivados'].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
    <p role="status">{msg}</p>
    {!shown.length && <p className="m">Nenhum aluno encontrado.</p>}
    <div>{shown.map(s => <div className="li" key={s.id}>
      <div className="row"><Avatar name={s.name} /><div><b>{s.name}</b><div className="m">{s.student_subscriptions.length ? `Vence em ${br(lastEnd(s))}` : 'Sem pagamento registrado'}</div><Tag s={status(s)} /></div></div>
      <button onClick={() => open(s.id)}>Ver perfil</button>
    </div>)}</div>
  </section>
}
