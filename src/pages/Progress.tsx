import { useEffect, useId, useState } from 'react'
import { db, today } from '../lib/supabase'

const sp = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })
const day = (iso: string) => sp.format(new Date(iso))
const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
const fmt = (n: number) => (n > 0 ? '+' : '') + n.toFixed(1).replace('.', ',')
type Pt = { x: string; y: number }

export function Chart({ pts, unit }: { pts: Pt[]; unit: string }) {
  const gid = useId().replace(/:/g, '')
  if (pts.length < 2) return <p className="m">Ainda há poucos registros para desenhar o gráfico.</p>
  const W = 300, H = 120, P = 16, ys = pts.map(p => p.y), lo = Math.min(...ys), span = Math.max(...ys) - lo || 1
  const X = (i: number) => P + i * (W - 2 * P) / (pts.length - 1), Y = (v: number) => H - P - (v - lo) / span * (H - 2 * P - 12)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${Y(p.y)}`).join(' ')
  const last = pts.length - 1
  return <svg viewBox={`0 0 ${W} ${H + 16}`} width="100%" role="img" aria-label={`Gráfico de evolução em ${unit}`}>
    <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3B82F6" stopOpacity=".4" /><stop offset="1" stopColor="#3B82F6" stopOpacity="0" /></linearGradient></defs>
    <path d={`${line} L${X(last)},${H - P} L${X(0)},${H - P} Z`} fill={`url(#${gid})`} />
    <path d={line} fill="none" stroke="#06B6D4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    {pts.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.y)} r={i === last ? 5 : 3} fill={i === last ? '#8B5CF6' : '#fff'} />)}
    <text x={X(last)} y={Y(pts[last].y) - 9} textAnchor="end" fill="#fff" fontSize="11" fontWeight="600">{pts[last].y} {unit}</text>
    <text x={P} y={H + 10} fill="#94a3b8" fontSize="10">{dm(pts[0].x)}</text>
    <text x={W - P} y={H + 10} fill="#94a3b8" fontSize="10" textAnchor="end">{dm(pts[last].x)}</text>
  </svg>
}

export default function Progress({ studentId, editable }: { studentId: string; editable?: boolean }) {
  const [sessions, setSessions] = useState<any[]>()
  const [logs, setLogs] = useState<any[]>([])
  const [weights, setWeights] = useState<Pt[]>([])
  const [ex, setEx] = useState('')
  const [kg, setKg] = useState('')
  const [msg, setMsg] = useState('')
  const load = async () => {
    const [s, l, w] = await Promise.all([
      db.from('workout_sessions').select('id,started_at').eq('student_id', studentId).eq('status', 'completed').order('started_at'),
      db.from('workout_set_logs').select('item_name,load_kg,workout_sessions!inner(started_at,student_id,status)').eq('workout_sessions.student_id', studentId).eq('workout_sessions.status', 'completed').not('load_kg', 'is', null),
      db.from('body_weight_logs').select('logged_on,weight_kg').eq('student_id', studentId).order('logged_on')])
    if (s.error || l.error || w.error) return setMsg('Erro ao carregar o progresso.')
    setSessions(s.data); setLogs(l.data as any[]); setWeights(w.data.map(x => ({ x: x.logged_on, y: Number(x.weight_kg) })))
  }
  useEffect(() => { load() }, [studentId])
  async function saveWeight() {
    const v = Number(kg.replace(',', '.'))
    if (!(v >= 20 && v <= 400)) return setMsg('Informe um peso válido em kg.')
    const r = await db.from('body_weight_logs').upsert({ student_id: studentId, weight_kg: v, logged_on: today() }, { onConflict: 'student_id,logged_on' })
    setMsg(r.error ? 'Não foi possível salvar o peso.' : 'Peso registrado.')
    if (!r.error) { setKg(''); load() }
  }
  if (!sessions) return <p>{msg || 'Carregando…'}</p>

  const days = new Set(sessions.map(s => day(s.started_at)))
  const last28 = Array.from({ length: 28 }, (_, i) => sp.format(new Date(Date.now() - (27 - i) * 864e5)))
  const in30 = [...days].filter(d => d >= sp.format(new Date(Date.now() - 29 * 864e5))).length
  const byEx: Record<string, Record<string, number>> = {}
  logs.forEach(l => { const e = (byEx[l.item_name] ??= {}), d = day(l.workout_sessions.started_at); e[d] = Math.max(e[d] ?? 0, Number(l.load_kg)) })
  const names = Object.keys(byEx).sort((a, b) => Object.keys(byEx[b]).length - Object.keys(byEx[a]).length)
  const cur = byEx[ex] ? ex : names[0]
  const loadPts: Pt[] = cur ? Object.entries(byEx[cur]).sort().map(([x, y]) => ({ x, y })) : []
  const dl = (p: Pt[]) => p.length > 1 ? p[p.length - 1].y - p[0].y : 0

  return <div className="stack">
    <div className="kpi">
      <div><span className="n">{sessions.length}</span><span className="m">Treinos concluídos</span></div>
      <div><span className="n">{in30}</span><span className="m">Dias treinados em 30 dias</span></div>
      <div><span className="n">{weights.length ? `${weights[weights.length - 1].y} kg` : '-'}</span><span className="m">Peso atual</span></div>
      <div><span className="n">{weights.length > 1 ? `${fmt(dl(weights))} kg` : '-'}</span><span className="m">Variação do peso</span></div>
    </div>
    <div className="card">
      <h3>Frequência nos últimos 28 dias</h3>
      <div className="cal" style={{ marginTop: 10 }}>{last28.map(d => <i key={d} title={dm(d)} className={`${days.has(d) ? 'on' : ''} ${d === today() ? 'today' : ''}`}>{d.slice(8)}</i>)}</div>
      <p className="m" style={{ marginTop: 8 }}>Dias coloridos são dias em que um treino foi concluído.</p>
    </div>
    <div className="card stack">
      <h3>Evolução de carga</h3>
      {!names.length ? <p className="m">As cargas aparecem aqui depois que o primeiro treino for concluído.</p> : <>
        <select value={cur} onChange={e => setEx(e.target.value)}>{names.map(n => <option key={n}>{n}</option>)}</select>
        <Chart pts={loadPts} unit="kg" />
        <p className="m">Maior carga: {Math.max(...loadPts.map(p => p.y))} kg{loadPts.length > 1 ? `. Variação desde o início: ${fmt(dl(loadPts))} kg.` : '.'}</p></>}
    </div>
    <div className="card stack">
      <h3>Peso corporal</h3>
      <Chart pts={weights} unit="kg" />
      {editable && <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input inputMode="decimal" placeholder="Seu peso hoje (kg)" value={kg} onChange={e => setKg(e.target.value)} />
        <button className="pri" onClick={saveWeight}>Salvar</button></div>}
      {!editable && !weights.length && <p className="m">O aluno ainda não registrou o peso.</p>}
    </div>
    <p role="status">{msg}</p>
  </div>
}
