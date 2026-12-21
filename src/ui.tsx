import { db, today } from './lib/supabase'
export type Sub = { id: string; paid_at?: string; plan_name: string; amount: number; starts_on: string; ends_on: string }
export type Student = { user_id?: string | null; archived_at?: string | null; id: string; name: string; email: string; phone: string; cpf: string; student_subscriptions: Sub[] }
export const lastEnd = (s: Student) => s.student_subscriptions.map(x => x.ends_on).sort().pop() ?? ''
export function status(s: Student) {
  const now = today()
  const current = s.student_subscriptions.filter(x => x.starts_on <= now && x.ends_on >= now)
  if (!current.length) return s.student_subscriptions.length ? 'Vencido' : 'Sem plano'
  const days = (Date.parse(lastEnd(s)) - Date.parse(now)) / 86400000
  return days <= 7 ? 'Vencendo' : 'Ativo'
}
export const Tag = ({ s }: { s: string }) => <span className={`tag ${s}`}>{s}</span>
export const Avatar = ({ name }: { name: string }) => <span className="av">{name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>
export type Ex = { id?: string; name: string; modality: string; category: string; equipment: string; instructions: string; video_url: string; difficulty?: string; mine?: boolean }
// junta o catálogo pronto da Decillion com os exercícios criados pelo professor
export async function fetchAll(): Promise<Ex[]> {
  const [c, m] = await Promise.all([db.from('catalog_exercises').select('*'), db.from('exercises').select('*')])
  if (c.error || m.error) throw new Error('falha')
  return [...(m.data as Ex[]).map(x => ({ ...x, mine: true })), ...(c.data as Ex[])].sort((a, b) => a.name.localeCompare(b.name))
}
type Pose = number[] // [x do quadril, y do quadril, tronco, braço, antebraço, coxa, canela]: ângulos absolutos, 0 = para baixo, 90 = para a frente
type Tpl = { A: Pose; B: Pose; bench?: string; w?: boolean; ball?: number[]; g?: number }
const st = (a: Pose, b: Pose, x: Partial<Tpl> = {}): Tpl => ({ A: a, B: b, ...x })
const T: Record<string, Tpl> = {
  stand: st([100, 60, 180, 0, 0, 0, 0], [100, 58, 180, 10, 10, 0, 0], { g: 112 }),
  pressH: st([120, 76, 270, 180, 180, 120, 10], [120, 76, 270, 330, 180, 120, 10], { bench: '34,86 150,86', w: true, g: 91 }),
  skull: st([120, 76, 270, 180, 180, 120, 10], [120, 76, 270, 180, 250, 120, 10], { bench: '34,86 150,86', w: true, g: 91 }),
  pressI: st([130, 84, 225, 190, 190, 120, 10], [130, 84, 225, 300, 180, 120, 10], { bench: '109,63 134,88 152,88', w: true, g: 98 }),
  pressV: st([100, 84, 180, 180, 180, 90, 0], [100, 84, 180, 90, 180, 90, 0], { w: true, g: 111 }),
  pullV: st([100, 84, 180, 180, 180, 90, 0], [100, 84, 180, 350, 140, 90, 0], { w: true, g: 111 }),
  pullH: st([100, 60, 180, 90, 90, 0, 0], [100, 60, 180, 60, 120, 0, 0], { w: true, g: 112 }),
  row: st([90, 62, 125, 0, 0, 355, 10], [90, 62, 125, 235, 0, 355, 10], { w: true, g: 114 }),
  hinge: st([100, 60, 180, 0, 0, 0, 0], [86, 62, 110, 0, 0, 350, 10], { w: true, g: 112 }),
  squat: st([100, 60, 180, 90, 90, 0, 0], [80, 78, 150, 90, 90, 80, 340], { w: true, g: 112 }),
  ext: st([70, 84, 195, 0, 0, 90, 0], [70, 84, 195, 0, 0, 90, 90], { g: 111 }),
  legcurl: st([100, 60, 180, 0, 0, 0, 0], [100, 60, 180, 0, 0, 0, 235], { g: 112 }),
  bridge: st([110, 90, 265, 0, 0, 120, 10], [110, 76, 245, 0, 0, 120, 10]),
  calf: st([100, 60, 180, 0, 0, 0, 0], [100, 54, 180, 0, 0, 0, 0], { g: 112 }),
  raise: st([100, 60, 180, 0, 0, 0, 0], [100, 60, 180, 90, 90, 0, 0], { w: true, g: 112 }),
  curl: st([100, 60, 180, 0, 0, 0, 0], [100, 60, 180, 0, 150, 0, 0], { w: true, g: 112 }),
  crunch: st([120, 82, 270, 200, 200, 120, 10], [120, 82, 235, 200, 200, 120, 10], { g: 95 }),
  legraise: st([60, 84, 270, 90, 90, 100, 100], [60, 84, 270, 90, 90, 170, 170], { g: 91 }),
  pushup: st([100, 66, 250, 0, 0, 70, 70], [100, 78, 262, 330, 90, 70, 70], { g: 93 }),
  plank: st([100, 76, 255, 0, 90, 75, 75], [100, 73, 255, 0, 90, 75, 75], { g: 93 }),
  kick: st([100, 60, 178, 300, 300, 350, 295], [100, 60, 185, 60, 60, 40, 70], { ball: [148, 104], g: 112 }),
  run: st([100, 60, 172, 300, 330, 60, 10], [100, 60, 172, 60, 20, 330, 280], { g: 112 }),
  dribble: st([100, 60, 172, 300, 330, 60, 10], [100, 60, 172, 60, 20, 330, 280], { ball: [150, 108], g: 112 }),
  head: st([100, 60, 190, 300, 300, 0, 0], [100, 60, 150, 60, 60, 0, 0], { ball: [131, 17], g: 112 }),
}
const R: [RegExp, string][] = [[/inclinado/, 'pressI'], [/supino|crucifixo/, 'pressH'], [/flexão|mergulho/, 'pushup'], [/prancha/, 'plank'], [/desenvolvimento/, 'pressV'],
  [/elevação (lateral|frontal)|remada alta/, 'raise'], [/puxada|barra fixa/, 'pullV'], [/face pull|crossover/, 'pullH'], [/remada/, 'row'], [/stiff|terra/, 'hinge'],
  [/agachamento|leg press|afundo/, 'squat'], [/extensora/, 'ext'], [/flexora/, 'legcurl'], [/pélvica/, 'bridge'], [/panturrilha/, 'calf'], [/testa/, 'skull'],
  [/rosca|tríceps/, 'curl'], [/abdominal/, 'crunch'], [/elevação de pernas/, 'legraise'], [/condução/, 'dribble'], [/cabeceio/, 'head'],
  [/passe|domínio|chute|finalização|rondo|coordenação/, 'kick'], [/escada|circuito|tiro/, 'run']]
type P2 = [number, number]
const mv = (p: P2, l: number, d: number): P2 => [p[0] + l * Math.sin(d * Math.PI / 180), p[1] + l * Math.cos(d * Math.PI / 180)]
const J = (p: Pose) => { const hip: P2 = [p[0], p[1]], sh = mv(hip, 34, p[2]), el = mv(sh, 20, p[3]), ha = mv(el, 18, p[4]), kn = mv(hip, 26, p[5]), fo = mv(kn, 26, p[6]); return { hip, sh, el, ha, kn, fo, hd: mv(sh, 11, p[2]) } }
type Jt = ReturnType<typeof J>
const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const an = (attr: string, x: number, y: number) => <animate attributeName={attr} values={`${x};${y};${x}`} keyTimes="0;.5;1" dur="2.4s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1" />

// figura original em vista lateral: dois quadros (início e fim) animados; o músculo trabalhado fica em vermelho
export const slug = (n: string) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// exercícios que têm imagem própria em public/exercicios/<slug>-1.webp e <slug>-2.webp (início e fim do movimento)
export const IMG = ['triceps-testa', 'triceps-frances-com-halter', 'triceps-na-polia-com-barra', 'triceps-na-polia-com-corda', 'mergulho-no-banco', 'rosca-martelo', 'rosca-direta-com-barra', 'remada-curvada-com-barra', 'remada-baixa-na-polia', 'puxada-frontal', 'voador-peck-deck', 'supino-reto-com-halteres', 'supino-reto-com-barra', 'supino-inclinado-com-halteres', 'supino-inclinado-com-barra', 'flexao-de-bracos', 'crucifixo-com-halteres', 'crossover-na-polia', 'abdominal-crunch', 'abdominal-remador', 'prancha', 'elevacao-de-pernas', 'elevacao-de-joelhos-na-barra-fixa', 'remada-alta', 'elevacao-lateral', 'elevacao-frontal', 'desenvolvimento-com-halteres', 'stiff-com-barra', 'levantamento-terra', 'panturrilha-sentada', 'panturrilha-em-pe', 'afundo-com-halteres', 'agachamento-livre', 'leg-press-45', 'mesa-flexora', 'cadeira-extensora', 'rosca-concentrada', 'rosca-alternada-com-halteres', 'rosca-alternada-sentada', 'abdominal-obliquo', 'abdominal-infra', 'barra-fixa', 'face-pull', 'elevacao-pelvica']
export function Anim({ name, category = '' }: { name: string; category?: string }) {
  const sl = slug(name)
  if (IMG.includes(sl)) return <div className="fx" role="img" aria-label={`Animação do exercício ${name}`}><img src={`/exercicios/${sl}-1.webp`} alt="" /><img src={`/exercicios/${sl}-2.webp`} alt="" /></div>
  const n = name.toLowerCase(), c = category.toLowerCase()
  const key = R.find(([r]) => r.test(n))?.[1] ?? 'stand', t = T[key], a = J(t.A), b = J(t.B)
  const fut = !!t.ball || key === 'run'
  const legs = /pernas|posterior|glúteos|panturrilha/.test(c) || fut, arms = /bíceps|tríceps/.test(c), sho = /ombros/.test(c)
  const ln = (k: string, f: (j: Jt) => P2[], w: number, red: boolean) => {
    const [p, q] = f(a), [r, s] = f(b)
    return <line key={k} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={red ? '#ef4444' : '#94a3b8'} strokeWidth={w} strokeLinecap="round">{an('x1', p[0], r[0])}{an('y1', p[1], r[1])}{an('x2', q[0], s[0])}{an('y2', q[1], s[1])}</line>
  }
  const dot = (k: string, f: (j: Jt) => P2, r: number, fill: string) => {
    const p = f(a), q = f(b)
    return <circle key={k} cx={p[0]} cy={p[1]} r={r} fill={fill}>{an('cx', p[0], q[0])}{an('cy', p[1], q[1])}</circle>
  }
  return <svg viewBox="0 0 200 120" role="img" aria-label={`Animação do exercício ${name}`}>
    {t.g && <line x1="10" x2="190" y1={t.g} y2={t.g} stroke="#334155" strokeWidth="2" />}
    {t.bench && <polyline points={t.bench} fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
    {ln('th', j => [j.hip, j.kn], 9, legs)}{ln('sh', j => [j.kn, j.fo], 7, legs)}
    {ln('to', j => [j.hip, j.sh], 13, false)}
    {/peito/.test(c) && ln('ch', j => [j.sh, mid(j.sh, j.hip)], 13, true)}
    {/costas/.test(c) && ln('ba', j => [j.sh, j.hip], 13, true)}
    {/abdômen/.test(c) && ln('ab', j => [mid(j.sh, j.hip), j.hip], 13, true)}
    {ln('ua', j => [j.sh, j.el], 7, arms || sho)}{ln('fa', j => [j.el, j.ha], 6, arms)}
    {dot('hd', j => j.hd, 7.5, '#cbd5e1')}
    {t.w && dot('wt', j => j.ha, 5, '#3B82F6')}
    {t.ball && <circle cx={t.ball[0]} cy={t.ball[1]} r="5" fill="#fff" stroke="#64748b" />}
  </svg>
}
export function Video({ url, name, category }: { url: string; name?: string; category?: string }) {
  if (!url) return name
    ? <a className={`thumb${IMG.includes(slug(name)) ? ' sq' : ''}`} href={`https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' execução correta')}`} target="_blank" rel="noreferrer">
        <Anim name={name} category={category} />{category && <span className="badge l">● {category}</span>}<span className="badge">▶ Ver vídeo no YouTube</span></a>
    : <div className="vid m">Sem vídeo cadastrado</div>
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)
  if (yt && /youtu/.test(url)) return <iframe className="vid" src={`https://www.youtube-nocookie.com/embed/${yt[1]}`} title="Vídeo do exercício" allowFullScreen />
  if (/\.(mp4|webm)(\?|$)/i.test(url)) return <video className="vid" src={url} controls playsInline />
  return <a className="vid" href={url} target="_blank" rel="noreferrer">Abrir vídeo em outra aba</a>
}
