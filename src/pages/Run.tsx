import { useEffect, useState } from 'react'
import { db } from '../lib/supabase'
import { Anim } from '../ui'
import { METHODS, groupName } from '../methods'

export type Item = { id: string; position: number; name: string; category: string; sets: number | null; reps: number | null; load_kg: number | null; rest_s: number | null; duration_min: number | null; notes: string; method?: string; group_no?: number | null; set_plan?: { rows: { reps: number; load_kg: number | null; label: string }[] } | null }
type V = [string, string]

export default function Run({ studentId, plan, items, onExit }: { studentId: string; plan: { id: string; name: string }; items: Item[]; onExit: (finished: boolean) => void }) {
  const [sid, setSid] = useState('')
  const [done, setDone] = useState<Record<string, boolean>>({})
  const [vals, setVals] = useState<Record<string, V>>({})
  const [effort, setEffort] = useState(7)
  const [notes, setNotes] = useState('')
  const [msg, setMsg] = useState('')
  const key = (x: Item, n: number) => `${x.position}:${n}`
  const count = (x: Item) => x.set_plan?.rows?.length ?? (x.duration_min ? 1 : x.sets ?? 1)
  const total = items.reduce((t, x) => t + count(x), 0)
  const finished = Object.values(done).filter(Boolean).length
  const def = (x: Item, n = 1): V => { const r = x.set_plan?.rows?.[n - 1]; return r ? [r.load_kg?.toString() ?? '', String(r.reps)] : [x.load_kg?.toString() ?? '', String(x.duration_min ?? x.reps ?? '')] }

  useEffect(() => {
    (async () => {
      const open = await db.from('workout_sessions').select('id').eq('plan_id', plan.id).eq('student_id', studentId).eq('status', 'in_progress').order('started_at', { ascending: false }).limit(1)
      let id: string | undefined = open.data?.[0]?.id
      if (!id) {
        const r = await db.from('workout_sessions').insert({ student_id: studentId, plan_id: plan.id, plan_name: plan.name }).select('id').single()
        if (r.error) return setMsg(`Não foi possível iniciar o treino: ${r.error.message}`)
        id = r.data.id as string
      }
      setSid(id)
      const l = await db.from('workout_set_logs').select('*').eq('session_id', id)
      const d: Record<string, boolean> = {}, v: Record<string, V> = {}
      ;(l.data ?? []).forEach((r: any) => { const k = `${r.item_position}:${r.set_number}`; d[k] = true; v[k] = [r.load_kg?.toString() ?? '', String(r.minutes ?? r.reps)] })
      setDone(d); setVals(v)
    })()
  }, [])

  async function toggle(x: Item, n: number) {
    const k = key(x, n)
    if (!sid) return setMsg('O treino ainda não foi iniciado no banco. Volte e abra o treino de novo.')
    if (done[k]) {
      const r = await db.from('workout_set_logs').delete().eq('session_id', sid).eq('item_position', x.position).eq('set_number', n)
      return r.error ? setMsg('Não foi possível desfazer.') : setDone({ ...done, [k]: false })
    }
    const v = vals[k] ?? def(x, n), reps = Number(v[1])
    if (!(reps > 0)) return setMsg(x.duration_min ? 'Informe os minutos feitos.' : 'Informe as repetições feitas.')
    if (!x.duration_min && (v[0].trim() === '' || !(Number(v[0].replace(',', '.')) >= 0))) return setMsg('Informe a carga em kg. Use 0 se for só com o peso do corpo.')
    const r = await db.from('workout_set_logs').upsert({ session_id: sid, item_position: x.position, item_name: x.name, set_number: n,
      load_kg: x.duration_min || !v[0] ? null : Number(v[0].replace(',', '.')), reps: x.duration_min ? null : reps, minutes: x.duration_min ? reps : null }, { onConflict: 'session_id,item_position,set_number' })
    if (r.error) return setMsg(`Não foi possível salvar: ${r.error.message}`)
    setMsg(''); setDone({ ...done, [k]: true })
  }
  async function finish() {
    if (finished < total) return setMsg(`Faltam ${total - finished} para concluir. Marque o que você fez.`)
    const r = await db.from('workout_sessions').update({ status: 'completed', finished_at: new Date().toISOString(), effort, notes }).eq('id', sid)
    r.error ? setMsg(`Não foi possível finalizar: ${r.error.message}`) : onExit(true)
  }
  const groupTag = (x: Item) => { if (x.group_no == null) return null
    const mates = items.filter(i => i.group_no === x.group_no), gi = [...new Set(items.filter(i => i.group_no != null).map(i => i.group_no))].indexOf(x.group_no)
    return <span className="tag Fut" style={{ marginLeft: 6 }}>{groupName(mates.length)} {String.fromCharCode(65 + gi)}{mates.indexOf(x) + 1}</span> }
  const set = (k: string, x: Item, i: number, val: string) => { const v: V = [...(vals[k] ?? def(x, Number(k.split(':')[1])))]; v[i] = val; setVals({ ...vals, [k]: v }) }

  return <section className="stack">
    <button className="justify-self-start" onClick={() => onExit(false)}>← Sair e continuar depois</button>
    {msg && <div className="card" role="alert" style={{ position: 'sticky', top: 8, zIndex: 5, borderColor: '#ef4444' }}>{msg}</div>}
    <h1>{plan.name}</h1>
    <div><div className="prog"><div style={{ width: `${total ? finished / total * 100 : 0}%` }} /></div><p className="m">{finished} de {total} concluídos</p></div>
    {items.map(x => <div className="card stack" key={x.id}>
      <div className="row" style={{ flexWrap: 'nowrap' }}><div className="mini"><Anim name={x.name} category={x.category} /></div>
        <div><b>{x.name}</b>{groupTag(x)}<div className="m">Prescrito: {x.duration_min ? `${x.duration_min} min` : `${x.sets} × ${x.reps}${x.load_kg ? `, ${x.load_kg} kg` : ''}`}{x.rest_s ? `, descanso ${x.rest_s} s` : ''}</div>{x.method && x.method !== 'tradicional' && <div className="m">Método: {METHODS[x.method]}. {x.method === 'restpause' ? 'Descanse 15 s entre as mini-séries.' : x.method === 'dropset' ? 'Reduza a carga sem descansar entre os drops.' : 'A carga e as repetições mudam a cada série.'}</div>}{x.group_no != null && <div className="m">Faça os exercícios do mesmo grupo em sequência e descanse só depois do último.</div>}</div></div>
      {Array.from({ length: count(x) }, (_, i) => i + 1).map(n => { const k = key(x, n), v = vals[k] ?? def(x, n)
        return <div className="setrow" key={n}>
          <span className="m">{x.duration_min ? 'Minutos' : (x.set_plan?.rows?.[n - 1]?.label ?? `Série ${n}`)}</span>
          {x.duration_min ? <span /> : <input inputMode="decimal" aria-label="Carga em kg" placeholder="kg" value={v[0]} onChange={e => set(k, x, 0, e.target.value)} />}
          <input inputMode="numeric" aria-label={x.duration_min ? 'Minutos feitos' : 'Repetições feitas'} placeholder={x.duration_min ? 'min' : 'reps'} value={v[1]} onChange={e => set(k, x, 1, e.target.value)} />
          <button className={done[k] ? 'pri' : ''} aria-label={`Concluir ${x.duration_min ? 'atividade' : 'série ' + n}`} onClick={() => toggle(x, n)}>✓</button>
        </div> })}
      {x.notes && <p className="m">Observação do personal: {x.notes}</p>}
    </div>)}
    <h2>Como foi o esforço? {effort}/10</h2>
    <div className="row">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <button key={n} className={effort === n ? 'on' : ''} onClick={() => setEffort(n)}>{n}</button>)}</div>
    <textarea placeholder="Observações do treino" rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
    <button className="pri big" onClick={finish}>Finalizar treino</button>
  </section>
}
