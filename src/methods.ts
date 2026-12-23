export const METHODS: Record<string, string> = { tradicional: 'Tradicional', dropset: 'Drop-set', restpause: 'Rest-pause', piramide_c: 'Pirâmide crescente', piramide_d: 'Pirâmide decrescente' }
export type SetRow = { reps: number; load_kg: number | null; label: string }
export const groupName = (n: number) => n === 2 ? 'Bi-set' : n === 3 ? 'Tri-set' : 'Circuito'
// transforma o método escolhido em uma lista série a série (é o que o aluno vê e registra)
export function buildRows(m: string, n: number, reps: number, load: number | null, p: { r2: number; l2: number; drops: number; pct: number }): SetRow[] {
  const half = (v: number) => Math.round(v * 2) / 2, L = load ?? 0
  if (m === 'piramide_c' || m === 'piramide_d') return Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0
    return { reps: Math.round(reps + (p.r2 - reps) * t), load_kg: load === null ? null : half(L + (p.l2 - L) * t), label: `Série ${i + 1}` } })
  const rows: SetRow[] = Array.from({ length: n }, (_, i) => ({ reps, load_kg: load, label: `Série ${i + 1}` }))
  if (m === 'dropset') for (let k = 1; k <= p.drops; k++) rows.push({ reps, load_kg: load === null ? null : half(L * Math.pow(1 - p.pct / 100, k)), label: `Drop ${k}` })
  if (m === 'restpause') for (let k = 1; k <= p.drops; k++) rows.push({ reps: p.r2 || reps, load_kg: load, label: `Mini ${k}` })
  return rows
}
