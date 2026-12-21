import { useEffect, useState } from 'react'
import { db } from '../lib/supabase'
import { fetchAll, type Ex, Anim } from '../ui'

type Item = Ex & Record<'sets' | 'reps' | 'rest_s' | 'duration_min' | 'load_kg' | 'notes', string>
type Draft = { name: string; modality: string; items: Item[]; to: string[] }
type Plan = { id: string; name: string; modality: string; training_plan_items: { id: string }[]; training_assignments: { students: { name: string } | null }[] }
const blank: Draft = { name: '', modality: 'Musculação', items: [], to: [] }

export default function Workouts({ uid }: { uid: string }) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [all, setAll] = useState<Ex[]>([])
  const [students, setStudents] = useState<{ id: string; name: string }[]>([])
  const [d, setD] = useState<Draft | null>(null)
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async () => {
    const r = await db.from('training_plans').select('id,name,modality,training_plan_items(id),training_assignments(students(name))').order('created_at', { ascending: false })
    if (r.error) setMsg('Erro ao carregar treinos.'); else setPlans(r.data as unknown as Plan[])
  }
  useEffect(() => {
    load()
    fetchAll().then(setAll).catch(() => setMsg('Erro ao carregar exercícios.'))
    db.from('students').select('id,name').is('archived_at', null).order('name').then(r => setStudents(r.data ?? []))
  }, [])

  const upd = (patch: Partial<Draft>) => setD(x => x && { ...x, ...patch })
  const add = (e: Ex) => upd({ items: [...d!.items, { ...e, sets: '3', reps: '10', load_kg: '', rest_s: '60', duration_min: '10', notes: '' }] })
  const edit = (i: number, k: keyof Item, v: string) => upd({ items: d!.items.map((x, j) => j === i ? { ...x, [k]: v } : x) })
  const move = (i: number, n: number) => { const l = [...d!.items]; if (!l[n]) return; [l[i], l[n]] = [l[n], l[i]]; upd({ items: l }) }

  async function save() {
    if (!d!.name.trim() || !d!.items.length || !d!.to.length) return setMsg('Informe o nome, ao menos um exercício e um aluno.')
    const fut = d!.modality === 'Futebol'
    setBusy(true)
    const p = await db.from('training_plans').insert({ name: d!.name.trim(), modality: d!.modality, personal_id: uid }).select('id').single()
    if (p.error) { setBusy(false); return setMsg('Não foi possível salvar o treino.') }
    const rows = d!.items.map((x, i) => ({
      plan_id: p.data.id, position: i, name: x.name, category: x.category, instructions: x.instructions, video_url: x.video_url, notes: x.notes,
      sets: fut ? null : Number(x.sets), reps: fut ? null : Number(x.reps), rest_s: fut ? null : Number(x.rest_s),
      load_kg: x.load_kg ? Number(x.load_kg) : null, duration_min: fut ? Number(x.duration_min) : null }))
    const it = await db.from('training_plan_items').insert(rows)
    const as = await db.from('training_assignments').insert(d!.to.map(s => ({ plan_id: p.data.id, student_id: s })))
    setBusy(false)
    if (it.error || as.error) { await db.from('training_plans').delete().eq('id', p.data.id); return setMsg('Não foi possível salvar. Confira os números e tente de novo.') }
    setD(null); setMsg('Treino salvo e enviado aos alunos.'); load()
  }
  async function remove(id: string) {
    if (!confirm('Excluir este treino? Os alunos deixam de vê-lo.')) return
    const { error } = await db.from('training_plans').delete().eq('id', id)
    setMsg(error ? 'Não foi possível excluir.' : 'Treino excluído.'); load()
  }
  const num = (i: number, k: keyof Item, label: string) =>
    <label className="m">{label}<input type="number" min="1" inputMode="numeric" value={d!.items[i][k] as string} onChange={e => edit(i, k, e.target.value)} /></label>

  if (d) {
    const fut = d.modality === 'Futebol'
    const found = all.filter(x => x.modality === d.modality && `${x.name} ${x.category}`.toLowerCase().includes(q.toLowerCase())).slice(0, 12)
    return <section className="stack">
      <button className="justify-self-start" onClick={() => setD(null)}>Voltar</button>
      <h1>Novo treino</h1>
      <input placeholder="Nome do treino (ex.: Treino A, peito e tríceps)" value={d.name} onChange={e => upd({ name: e.target.value })} />
      <div className="row">{['Musculação', 'Futebol'].map(m => <button key={m} className={d.modality === m ? 'on' : ''} onClick={() => upd({ modality: m, items: [] })}>{m}</button>)}</div>
      <h2>Exercícios do treino ({d.items.length})</h2>
      {!d.items.length && <p className="m">Pesquise abaixo e toque em Adicionar.</p>}
      {d.items.map((x, i) => <div className="card stack" key={i}>
        <div className="row sp"><h3>{i + 1}. {x.name}</h3><div className="row"><button onClick={() => move(i, i - 1)}>↑</button><button onClick={() => move(i, i + 1)}>↓</button><button onClick={() => upd({ items: d.items.filter((_, j) => j !== i) })}>Remover</button></div></div>
        <div className="row" style={{ alignItems: 'end' }}>
          {fut ? num(i, 'duration_min', 'Minutos') : <>{num(i, 'sets', 'Séries')}{num(i, 'reps', 'Repetições')}</>}
        </div>
        {!fut && <div className="row"><label className="m" style={{ flex: 1 }}>Carga sugerida (kg)<input type="number" min="0" step="0.5" value={x.load_kg} onChange={e => edit(i, 'load_kg', e.target.value)} /></label>{num(i, 'rest_s', 'Descanso (s)')}</div>}
        <input placeholder="Observação para o aluno" value={x.notes} onChange={e => edit(i, 'notes', e.target.value)} />
      </div>)}
      <h2>Adicionar da biblioteca</h2>
      <input placeholder={`Buscar exercício de ${d.modality.toLowerCase()}`} value={q} onChange={e => setQ(e.target.value)} />
      {found.map(x => <div className="li" key={x.id}><div className="mini"><Anim name={x.name} category={x.category} /></div><span style={{ flex: 1 }}><b>{x.name}</b><br /><span className="m">{x.category}</span></span><button onClick={() => add(x)}>Adicionar</button></div>)}
      <h2>Enviar para</h2>
      {!students.length && <p className="m">Cadastre um aluno primeiro.</p>}
      <div className="row">{students.map(s => <button key={s.id} className={d.to.includes(s.id) ? 'on' : ''} onClick={() => upd({ to: d.to.includes(s.id) ? d.to.filter(t => t !== s.id) : [...d.to, s.id] })}>{s.name}</button>)}</div>
      <p role="status">{msg}</p>
      <button className="pri big" disabled={busy} onClick={save}>Salvar e enviar</button>
    </section>
  }
  return <section className="stack">
    <h1>Treinos</h1>
    <button className="pri big" onClick={() => { setD(blank); setMsg(''); setQ('') }}>Montar novo treino</button>
    <p role="status">{msg}</p>
    {!plans.length && <p className="m">Nenhum treino montado ainda.</p>}
    {plans.map(p => <div className="card stack" key={p.id}>
      <div><h3>{p.name}</h3><p className="m">{p.modality}, {p.training_plan_items.length} exercícios<br />Alunos: {p.training_assignments.map(a => a.students?.name).filter(Boolean).join(', ') || 'nenhum'}</p></div>
      <button onClick={() => remove(p.id)}>Excluir treino</button>
    </div>)}
  </section>
}
