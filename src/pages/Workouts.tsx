import { useEffect, useState } from 'react'
import { db } from '../lib/supabase'
import { fetchAll, type Ex, Anim } from '../ui'
import { METHODS, buildRows } from '../methods'
import { useSub, has, Locked } from '../sub'

type P = { r2: string; l2: string; drops: string; pct: string }
type Item = Ex & Record<'sets' | 'reps' | 'rest_s' | 'duration_min' | 'load_kg' | 'notes', string> & { method: string; join: boolean; p: P }
type Draft = { id?: string; name: string; modality: string; category: string; template: boolean; items: Item[]; to: string[] }
type Row = { id: string; name: string; modality: string; category: string; version: number; training_plan_items: { id: string }[]; training_assignments: { students: { name: string } | null }[] }
const P0: P = { r2: '', l2: '', drops: '2', pct: '20' }
const blank = (template = false): Draft => ({ name: '', modality: 'Musculação', category: '', template, items: [], to: [] })
const fresh = (e: Ex): Item => ({ ...e, sets: '3', reps: '10', load_kg: '', rest_s: '60', duration_min: '10', notes: '', method: 'tradicional', join: false, p: P0 })
const fromRow = (r: any, modality: string): Item => { const pr = r.set_plan?.params
  return { name: r.name, modality, category: r.category ?? '', equipment: '', instructions: r.instructions ?? '', video_url: r.video_url ?? '',
    sets: String(pr?.sets ?? r.sets ?? ''), reps: String(pr?.reps ?? r.reps ?? ''), load_kg: pr ? (pr.load ?? '') + '' : r.load_kg != null ? String(r.load_kg) : '',
    rest_s: String(r.rest_s ?? ''), duration_min: String(r.duration_min ?? ''), notes: r.notes ?? '', method: r.method ?? 'tradicional', join: false, p: { ...P0, ...(pr?.p ?? {}) } } }
const payload = (d: Draft) => { const fut = d.modality === 'Futebol'; let g = 0
  return d.items.map((x, i) => {
    const joins = !fut && x.join && i > 0, starts = !fut && !joins && !!d.items[i + 1]?.join
    if (starts) g++
    const load = x.load_kg === '' ? null : Number(x.load_kg), p = { r2: Number(x.p.r2) || 0, l2: Number(x.p.l2) || 0, drops: Number(x.p.drops) || 0, pct: Number(x.p.pct) || 0 }
    const rows = fut || x.method === 'tradicional' ? null : buildRows(x.method, Number(x.sets), Number(x.reps), load, p)
    return { position: i, name: x.name, category: x.category, instructions: x.instructions, video_url: x.video_url, notes: x.notes, method: fut ? 'tradicional' : x.method,
      sets: fut ? null : rows ? rows.length : Number(x.sets), reps: fut ? null : rows ? rows[0].reps : Number(x.reps), rest_s: fut ? null : Number(x.rest_s),
      load_kg: load, duration_min: fut ? Number(x.duration_min) : null, group_no: joins || starts ? g : null,
      set_plan: rows ? { params: { sets: x.sets, reps: x.reps, load: x.load_kg, p: x.p }, rows } : null } }) }

export default function Workouts({ uid }: { uid: string }) {
  const [plans, setPlans] = useState<Row[]>([])
  const [tpls, setTpls] = useState<Row[]>([])
  const [all, setAll] = useState<Ex[]>([])
  const [students, setStudents] = useState<{ id: string; name: string }[]>([])
  const [d, setD] = useState<Draft | null>(null)
  const [versions, setVersions] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const { sub } = useSub()
  const adv = has(sub, 'metodos')
  const SEL = 'id,name,modality,category,version,training_plan_items(id),training_assignments(students(name))'
  const load = async () => {
    const [a, b] = await Promise.all([db.from('training_plans').select(SEL).eq('is_template', false).order('created_at', { ascending: false }), db.from('training_plans').select(SEL).eq('is_template', true).order('name')])
    if (a.error || b.error) return setMsg('Erro ao carregar treinos.')
    setPlans(a.data as unknown as Row[]); setTpls(b.data as unknown as Row[])
  }
  useEffect(() => { load(); fetchAll().then(setAll).catch(() => setMsg('Erro ao carregar exercícios.')); db.from('students').select('id,name').is('archived_at', null).order('name').then(r => setStudents(r.data ?? [])) }, [])

  async function open(r: Row, mode: 'edit' | 'use') {
    const { data, error } = await db.from('training_plan_items').select('*').eq('plan_id', r.id).order('position')
    if (error || !data) return setMsg('Não foi possível abrir o treino.')
    const items = data.map(x => fromRow(x, r.modality)); items.forEach((it, i) => { it.join = i > 0 && data[i].group_no != null && data[i].group_no === data[i - 1].group_no })
    setQ(''); setMsg(''); setVersions([]); scrollTo(0, 0)
    if (mode === 'use') return setD({ name: r.name, modality: r.modality, category: r.category, template: false, items, to: [] })
    setD({ id: r.id, name: r.name, modality: r.modality, category: r.category, template: tpls.some(t => t.id === r.id), items, to: [] })
    db.from('training_plan_versions').select('version,created_at,snapshot').eq('plan_id', r.id).order('version', { ascending: false }).then(v => setVersions(v.data ?? []))
  }
  async function copy(r: Row, name: string) {
    const { data } = await db.from('training_plan_items').select('*').eq('plan_id', r.id).order('position')
    const p = await db.from('training_plans').insert({ personal_id: uid, name, modality: r.modality, category: r.category, is_template: true }).select('id').single()
    if (p.error || !data) return setMsg('Não foi possível criar o modelo.')
    const it = await db.from('training_plan_items').insert(data.map(({ id, plan_id, ...x }: any) => ({ ...x, plan_id: p.data.id })))
    if (it.error) { await db.from('training_plans').delete().eq('id', p.data.id); return setMsg('Não foi possível copiar os exercícios.') }
    setMsg('Modelo criado.'); load()
  }
  async function save() {
    const x = d!, fut = x.modality === 'Futebol'
    if (!x.name.trim() || !x.items.length) return setMsg('Informe o nome e ao menos um exercício.')
    if (!x.id && !x.template && !x.to.length) return setMsg('Escolha pelo menos um aluno.')
    if (!fut && x.items.some(i => !(Number(i.sets) > 0) || !(Number(i.reps) > 0))) return setMsg('Preencha séries e repetições de todos os exercícios.')
    const items = payload(x); setBusy(true)
    if (x.id) {
      const { error } = await db.rpc('update_plan', { p_id: x.id, p_name: x.name.trim(), p_category: x.category.trim(), p_items: items })
      setBusy(false); if (error) return setMsg(error.message.includes('não estão disponíveis') ? error.message : 'Não foi possível salvar as alterações.')
      setD(null); setMsg('Treino atualizado. A versão anterior foi guardada.'); return load()
    }
    const p = await db.from('training_plans').insert({ name: x.name.trim(), modality: x.modality, personal_id: uid, category: x.category.trim(), is_template: x.template }).select('id').single()
    if (p.error) { setBusy(false); return setMsg('Não foi possível salvar o treino.') }
    const it = await db.from('training_plan_items').insert(items.map(i => ({ ...i, plan_id: p.data.id })))
    const as = x.template ? null : await db.from('training_assignments').insert(x.to.map(s => ({ plan_id: p.data.id, student_id: s })))
    setBusy(false)
    if (it.error || as?.error) { await db.from('training_plans').delete().eq('id', p.data.id); return setMsg('Não foi possível salvar. Nada foi gravado.') }
    setD(null); setMsg(x.template ? 'Modelo salvo.' : 'Treino salvo e enviado aos alunos.'); load()
  }
  async function remove(r: Row) {
    if (!confirm(`Excluir "${r.name}"? Os alunos deixam de vê-lo. O histórico dos treinos já feitos continua guardado.`)) return
    const { error } = await db.from('training_plans').delete().eq('id', r.id)
    setMsg(error ? 'Não foi possível excluir.' : 'Excluído.'); load()
  }
  const upd = (patch: Partial<Draft>) => setD(x => x && { ...x, ...patch })
  const edit = (i: number, patch: Partial<Item>) => upd({ items: d!.items.map((x, j) => j === i ? { ...x, ...patch } : x) })
  const move = (i: number, n: number) => { const l = [...d!.items]; if (!l[n]) return; [l[i], l[n]] = [l[n], l[i]]; l[0].join = false; upd({ items: l }) }
  const num = (i: number, k: 'sets' | 'reps' | 'rest_s' | 'duration_min', label: string) => <label className="m" style={{ flex: 1 }}>{label}<input type="number" min="1" inputMode="numeric" value={d!.items[i][k]} onChange={e => edit(i, { [k]: e.target.value })} /></label>
  const pn = (i: number, k: keyof P, label: string) => <label className="m" style={{ flex: 1 }}>{label}<input type="number" min="0" inputMode="decimal" value={d!.items[i].p[k]} onChange={e => edit(i, { p: { ...d!.items[i].p, [k]: e.target.value } })} /></label>

  if (d) {
    const fut = d.modality === 'Futebol'
    const found = all.filter(x => x.modality === d.modality && `${x.name} ${x.category}`.toLowerCase().includes(q.toLowerCase())).slice(0, 12)
    return <section className="stack">
      <button className="justify-self-start" onClick={() => setD(null)}>Voltar</button>
      <h1>{d.id ? 'Editar' : 'Novo'} {d.template ? 'modelo' : 'treino'}</h1>
      <input placeholder="Nome (ex.: Treino A, peito e tríceps)" value={d.name} onChange={e => upd({ name: e.target.value })} />
      {d.template && <input placeholder="Categoria do modelo (ex.: Hipertrofia)" value={d.category} onChange={e => upd({ category: e.target.value })} />}
      <div className="row">{['Musculação', 'Futebol'].map(m => <button key={m} disabled={!!d.id} className={d.modality === m ? 'on' : ''} onClick={() => upd({ modality: m, items: [] })}>{m}</button>)}</div>
      <h2>Exercícios ({d.items.length})</h2>
      {!d.items.length && <p className="m">Pesquise abaixo e toque em Adicionar.</p>}
      {d.items.map((x, i) => <div className="card stack" key={i} style={x.join ? { marginLeft: 14, borderLeft: '3px solid #3B82F6' } : undefined}>
        <div className="row sp"><h3>{i + 1}. {x.name}</h3><div className="row"><button onClick={() => move(i, i - 1)}>↑</button><button onClick={() => move(i, i + 1)}>↓</button><button onClick={() => upd({ items: d.items.filter((_, j) => j !== i) })}>Remover</button></div></div>
        {!fut && adv && i > 0 && <label className="row m" style={{ flexWrap: 'nowrap' }}><input type="checkbox" style={{ width: 22, height: 22 }} checked={x.join} onChange={e => edit(i, { join: e.target.checked })} /> Fazer em sequência com o exercício anterior (bi-set, tri-set ou circuito)</label>}
        {!fut && adv && <select value={x.method} onChange={e => edit(i, { method: e.target.value })}>{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        {fut ? <div className="row">{num(i, 'duration_min', 'Minutos')}</div> : <>
          <div className="row" style={{ flexWrap: 'nowrap' }}>{num(i, 'sets', 'Séries')}{num(i, 'reps', x.method.startsWith('piramide') ? 'Reps iniciais' : 'Repetições')}
            <label className="m" style={{ flex: 1 }}>{x.method.startsWith('piramide') ? 'Carga inicial' : 'Carga (kg)'}<input type="number" min="0" step="0.5" value={x.load_kg} onChange={e => edit(i, { load_kg: e.target.value })} /></label></div>
          {x.method.startsWith('piramide') && <div className="row" style={{ flexWrap: 'nowrap' }}>{pn(i, 'r2', 'Reps finais')}{pn(i, 'l2', 'Carga final (kg)')}</div>}
          {x.method === 'dropset' && <div className="row" style={{ flexWrap: 'nowrap' }}>{pn(i, 'drops', 'Quantos drops')}{pn(i, 'pct', 'Redução por drop (%)')}</div>}
          {x.method === 'restpause' && <div className="row" style={{ flexWrap: 'nowrap' }}>{pn(i, 'drops', 'Mini-séries')}{pn(i, 'r2', 'Reps por mini-série')}</div>}
          <div className="row">{num(i, 'rest_s', 'Descanso (s)')}</div>
          {x.method !== 'tradicional' && <p className="m">O drop-set e o rest-pause entram ao final das séries, e a pirâmide vai mudando série a série. O aluno vê e registra cada linha.</p>}</>}
        <input placeholder="Observação para o aluno" value={x.notes} onChange={e => edit(i, { notes: e.target.value })} />
      </div>)}
      <h2>Adicionar da biblioteca</h2>
      <input placeholder={`Buscar exercício de ${d.modality.toLowerCase()}`} value={q} onChange={e => setQ(e.target.value)} />
      {found.map(x => <div className="li" key={x.id}><div className="mini"><Anim name={x.name} category={x.category} /></div><span style={{ flex: 1 }}><b>{x.name}</b><br /><span className="m">{x.category}</span></span><button onClick={() => upd({ items: [...d.items, fresh(x)] })}>Adicionar</button></div>)}
      {!d.id && !d.template && <><h2>Enviar para</h2>{!students.length && <p className="m">Cadastre um aluno primeiro.</p>}
        <div className="row">{students.map(s => <button key={s.id} className={d.to.includes(s.id) ? 'on' : ''} onClick={() => upd({ to: d.to.includes(s.id) ? d.to.filter(t => t !== s.id) : [...d.to, s.id] })}>{s.name}</button>)}</div></>}
      {d.id && !d.template && <p className="m">Os alunos que já recebem este treino verão as alterações assim que você salvar.</p>}
      {!!versions.length && <details className="card"><summary>Versões anteriores ({versions.length})</summary>
        {versions.map(v => <p key={v.version} className="m" style={{ marginTop: 8 }}><b>Versão {v.version}</b> ({new Date(v.created_at).toLocaleDateString('pt-BR')}): {(v.snapshot.items ?? []).map((i: any) => i.name).join(', ')}</p>)}</details>}
      <p role="status">{msg}</p>
      <button className="pri big" disabled={busy} onClick={save}>{d.id ? 'Salvar alterações' : d.template ? 'Salvar modelo' : 'Salvar e enviar'}</button>
    </section>
  }
  const card = (r: Row, tpl: boolean) => <div className="card stack" key={r.id}>
    <div><h3>{r.name}</h3><p className="m">{r.modality}, {r.training_plan_items.length} exercícios, versão {r.version}{tpl && r.category ? `, ${r.category}` : ''}{!tpl && <><br />Alunos: {r.training_assignments.map(a => a.students?.name).filter(Boolean).join(', ') || 'nenhum'}</>}</p></div>
    <div className="row">{tpl && <button className="pri" onClick={() => open(r, 'use')}>Usar modelo</button>}<button onClick={() => open(r, 'edit')}>Editar</button>
      <button disabled={!tpl && !adv} onClick={() => copy(r, tpl ? `${r.name} (cópia)` : `${r.name} (modelo)`)}>{tpl ? 'Duplicar' : 'Salvar como modelo'}</button><button onClick={() => remove(r)}>Excluir</button></div></div>
  return <section className="stack">
    <h1>Treinos</h1>
    <div className="row"><button className="pri" onClick={() => { setD(blank()); setVersions([]); setMsg(''); setQ('') }}>Montar novo treino</button><button disabled={!adv} onClick={() => { setD(blank(true)); setVersions([]); setMsg(''); setQ('') }}>Novo modelo</button></div>
    {msg && <p role="status" className="card">{msg}</p>}
    {!plans.length && <p className="m">Nenhum treino montado ainda.</p>}
    {plans.map(r => card(r, false))}
    <h2>Modelos</h2>
    {!adv ? <Locked feature="metodos" /> : <>{!tpls.length && <p className="m">Nenhum modelo. Use "Salvar como modelo" em um treino ou crie um novo.</p>}
    {tpls.map(r => card(r, true))}</>}
  </section>
}
