import { createContext, useContext } from 'react'

export type Sub = { plan: string | null; features: string[]; student_limit: number | null; status: string | null; trial_ends_on: string | null; period_end: string | null; students: number }
export const EMPTY_SUB: Sub = { plan: null, features: [], student_limit: null, status: null, trial_ends_on: null, period_end: null, students: 0 }
export const FEATURES: Record<string, string> = { financeiro: 'Gestão financeira', avaliacoes: 'Avaliações físicas', presenca: 'Controle de presença', alertas: 'Alertas inteligentes', metodos: 'Métodos de treino e modelos' }
export const SubCtx = createContext<{ sub: Sub; reload: () => void }>({ sub: EMPTY_SUB, reload: () => {} })
export const useSub = () => useContext(SubCtx)
export const has = (sub: Sub, f: string) => sub.features.includes(f)
export function Locked({ feature }: { feature: string }) {
  const { sub } = useSub()
  return <div className="card"><b>🔒 {FEATURES[feature]}</b><p className="m">Este recurso não está incluído no seu plano{sub.plan ? ` (${sub.plan})` : ''}. Para liberar, peça a mudança de plano em Início, na seção Minha assinatura.</p></div>
}
