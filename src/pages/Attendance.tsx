import { useEffect, useState } from 'react'
import { db, today, br } from '../lib/supabase'

type S = 'present' | 'absent' | 'excused'
const LABEL: Record<S, string> = { present: 'Presente', absent: 'Faltou', excused: 'Falta justificada' }

export default function Attendance({ studentId }: { studentId: string }) {
  const [rows, setRows] = useState<{ day: string; status: S }[]>([])
  const [day, setDay] = useState(today())
  const [msg, setMsg] = useState('')
  const load = () => db.from('attendance').select('day,status').eq('student_id', studentId).gte('day', new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)).order('day', { ascending: false })
    .then(r => r.error ? setMsg('Erro ao carregar a presença.') : setRows(r.data as { day: string; status: S }[]))
  useEffect(() => { load() }, [studentId])
  async function mark(status: S) {
    const { error } = await db.from('attendance').upsert({ student_id: studentId, day, status }, { onConflict: 'student_id,day' })
    setMsg(error ? 'Não foi possível registrar.' : `${LABEL[status]} em ${br(day)}.`); if (!error) load()
  }
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
  const r30 = rows.filter(r => r.day >= since), n = (s: S) => r30.filter(r => r.status === s).length
  const pct = n('present') + n('absent') ? Math.round(n('present') / (n('present') + n('absent')) * 100) : null
  let streak = 0
  for (const r of rows) { if (r.status === 'absent') streak++; else if (r.status === 'present') break }
  return <div className="card stack">
    <h3>Presença</h3>
    <input type="date" value={day} max={today()} onChange={e => setDay(e.target.value)} aria-label="Data" />
    <div className="row">{(Object.keys(LABEL) as S[]).map(s => <button key={s} onClick={() => mark(s)}>{LABEL[s]}</button>)}</div>
    {msg && <p role="status">{msg}</p>}
    <p className="m">Últimos 30 dias: {n('present')} presenças, {n('absent')} faltas, {n('excused')} justificadas{pct !== null ? `. Frequência: ${pct}%` : ''}.</p>
    {streak >= 2 && <p style={{ color: '#fcd34d' }}>● Faltas recorrentes: {streak} faltas seguidas.</p>}
    {rows.slice(0, 8).map(r => <div className="li" key={r.day}><span>{br(r.day)}</span><span className="m">{LABEL[r.status]}</span></div>)}
  </div>
}
