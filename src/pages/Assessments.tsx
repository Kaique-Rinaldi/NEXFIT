import { useEffect, useState, type FormEvent } from 'react'
import { db, today, br } from '../lib/supabase'
import { Chart } from './Progress'

type A = { id: string; assessed_on: string; weight_kg: number; height_cm: number; bmi: number; notes: string }
const f1 = (n: number) => Number(n).toFixed(1).replace('.', ',')
const delta = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + f1(Math.abs(n))

export default function Assessments({ studentId }: { studentId: string }) {
  const [list, setList] = useState<A[]>([])
  const [msg, setMsg] = useState('')
  const load = () => db.from('assessments').select('*').eq('student_id', studentId).order('assessed_on').then(r => r.error ? setMsg('Erro ao carregar as avaliações.') : setList(r.data as A[]))
  useEffect(() => { load() }, [studentId])
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, v = Object.fromEntries(new FormData(form)) as Record<string, string>
    const w = Number(v.w.replace(',', '.')), h = Number(v.h.replace(',', '.'))
    if (!(w >= 20 && w <= 400)) return setMsg('Peso inválido: use entre 20 e 400 kg.')
    if (!(h >= 80 && h <= 250)) return setMsg('Altura inválida: use entre 80 e 250 cm.')
    const { error } = await db.from('assessments').insert({ student_id: studentId, assessed_on: v.d, weight_kg: w, height_cm: h, notes: v.n.trim() })
    if (error) return setMsg('Não foi possível salvar a avaliação.')
    form.reset(); setMsg('Avaliação salva.'); load()
  }
  async function remove(a: A) {
    if (!confirm(`Excluir a avaliação de ${br(a.assessed_on)}?`)) return
    const { error } = await db.from('assessments').delete().eq('id', a.id)
    setMsg(error ? 'Não foi possível excluir.' : 'Avaliação excluída.'); load()
  }
  const first = list[0], last = list[list.length - 1]
  return <div className="stack">
    <form className="card stack" onSubmit={add}>
      <h3>Nova avaliação</h3>
      <label className="m">Data<input name="d" type="date" defaultValue={today()} required /></label>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <label className="m" style={{ flex: 1 }}>Peso (kg)<input name="w" inputMode="decimal" required /></label>
        <label className="m" style={{ flex: 1 }}>Altura (cm)<input name="h" inputMode="decimal" defaultValue={last ? String(last.height_cm) : ''} required /></label></div>
      <input name="n" placeholder="Observações do profissional" />
      <button className="pri">Salvar avaliação</button>
      {msg && <p role="status">{msg}</p>}
    </form>
    {last && <div className="card stack">
      <h3>Evolução</h3>
      <p>Última avaliação ({br(last.assessed_on)}): <b>{f1(last.weight_kg)} kg</b>, IMC <b>{f1(last.bmi)}</b></p>
      {first !== last && <p className="m">Comparado à primeira ({br(first.assessed_on)}): peso {delta(last.weight_kg - first.weight_kg)} kg, IMC {delta(last.bmi - first.bmi)}.</p>}
      <p className="m">Peso (kg)</p><Chart pts={list.map(a => ({ x: a.assessed_on, y: Number(a.weight_kg) }))} unit="kg" />
      <p className="m">IMC</p><Chart pts={list.map(a => ({ x: a.assessed_on, y: Number(a.bmi) }))} unit="" />
      <p className="m">O IMC é um indicador informativo e não serve, sozinho, como diagnóstico de saúde.</p>
    </div>}
    {[...list].reverse().map(a => <div className="li" key={a.id}>
      <span>{br(a.assessed_on)}: {f1(a.weight_kg)} kg, {f1(a.height_cm)} cm, IMC {f1(a.bmi)}{a.notes && <><br /><span className="m">{a.notes}</span></>}</span>
      <button onClick={() => remove(a)}>Excluir</button></div>)}
    {!list.length && <p className="m">Nenhuma avaliação registrada.</p>}
  </div>
}
