import { useEffect, useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'
import { Video, fetchAll, type Ex } from '../ui'

const empty: Ex = { name: '', modality: 'Musculação', category: '', equipment: '', instructions: '', video_url: '' }

export default function Exercises({ uid }: { uid: string }) {
  const [list, setList] = useState<Ex[]>([])
  const [form, setForm] = useState<Ex | null>(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('Todos')
  const [grp, setGrp] = useState('Todos')
  const [msg, setMsg] = useState('')
  const load = () => fetchAll().then(setList).catch(() => setMsg('Erro ao carregar.'))
  useEffect(() => { load() }, [])
  const edit = (x: Ex | null) => { setForm(x); setMsg(''); scrollTo(0, 0) }
  async function save(e: FormEvent) {
    e.preventDefault()
    const { mine, difficulty, ...row } = form!
    const { error } = await db.from('exercises').upsert({ ...row, video_url: row.video_url.trim(), personal_id: uid })
    if (error) return setMsg('Não salvou. O link do vídeo precisa começar com https://')
    edit(null); setMsg('Exercício salvo.'); load()
  }
  async function remove(id: string) {
    if (!confirm('Excluir este exercício?')) return
    const { error } = await db.from('exercises').delete().eq('id', id)
    setMsg(error ? 'Não foi possível excluir.' : 'Exercício excluído.'); load()
  }
  const field = (k: 'name' | 'category' | 'equipment' | 'instructions' | 'video_url', label: string) =>
    <input placeholder={label} value={form![k]} required={k === 'name'} onChange={e => setForm({ ...form!, [k]: e.target.value })} />
  if (form) return <section className="stack">
    <button className="justify-self-start" onClick={() => edit(null)}>Voltar</button>
    <h1>{form.id ? 'Editar exercício' : 'Novo exercício'}</h1>
    <form className="card stack" onSubmit={save}>
      {field('name', 'Nome')}
      <select value={form.modality} onChange={e => setForm({ ...form, modality: e.target.value })}><option>Musculação</option><option>Futebol</option></select>
      {field('category', 'Grupo muscular ou categoria')}{field('equipment', 'Equipamentos')}{field('instructions', 'Instruções')}{field('video_url', 'Link do vídeo (https://)')}
      <button className="pri big">Salvar exercício</button>
      <p role="status">{msg}</p>
    </form>
  </section>
  const shown = list.filter(x => `${x.name} ${x.category}`.toLowerCase().includes(q.toLowerCase()) && (filter === 'Todos' || x.modality === filter) && (grp === 'Todos' || x.category === grp))
  const groups = [...new Set(list.filter(x => filter === 'Todos' || x.modality === filter).map(x => x.category))].sort()
  return <section className="stack">
    <h1>Biblioteca de exercícios</h1><p className="m">{list.length} exercícios prontos para usar nos treinos.</p>
    <button className="pri big" onClick={() => edit(empty)}>Criar exercício próprio</button>
    <input placeholder="Buscar exercício" value={q} onChange={e => setQ(e.target.value)} />
    <div className="row">{['Todos', 'Musculação', 'Futebol'].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => { setFilter(f); setGrp('Todos') }}>{f}</button>)}</div>
    <select value={grp} onChange={e => setGrp(e.target.value)}><option value="Todos">Todos os grupos musculares e categorias</option>{groups.map(g => <option key={g}>{g}</option>)}</select>
    <p className="m">{shown.length} exercícios encontrados</p>
    <p role="status">{msg}</p>
    {!shown.length && <p className="m">Nenhum exercício encontrado.</p>}
    {shown.map(x => <article key={x.id} className="card stack">
      <Video url={x.video_url} name={x.name} category={x.category} />
      <div className="row sp"><h3>{x.name}</h3>{x.mine && <span className="tag">Meu</span>}</div>
      <div className="row"><span className="tag Fut">{x.modality}</span><span className="tag Fut">{x.category}</span><span className={`tag ${x.difficulty ?? 'Fut'}`}>{x.difficulty ?? 'Personalizado'}</span></div>
      <p className="m">Equipamentos: {x.equipment || 'nenhum'}</p>
      <details><summary>Como executar</summary><p className="mt-2">{x.instructions || 'Sem instruções.'}</p></details>
      {x.mine && <div className="row"><button onClick={() => edit(x)}>Editar</button><button onClick={() => remove(x.id!)}>Excluir</button></div>}
    </article>)}
  </section>
}
