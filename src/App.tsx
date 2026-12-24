import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db, ARRIVED_BY_LINK } from './lib/supabase'
import Login from './pages/Login'
import SetPassword from './pages/SetPassword'
import Admin from './pages/Admin'
import Finance from './pages/Finance'
import { SubCtx, EMPTY_SUB, has, Locked, type Sub } from './sub'
import Legal, { TERMS_VERSION } from './pages/Legal'
import Consent from './pages/Consent'
import Students from './pages/Students'
import Exercises from './pages/Exercises'
import Workouts from './pages/Workouts'
import Dashboard from './pages/Dashboard'
import StudentHome from './pages/StudentHome'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState('')
  const [tab, setTab] = useState('Início')
  const [admin, setAdmin] = useState<boolean | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [focus, setFocus] = useState('')
  const [sub, setSub] = useState<Sub>(EMPTY_SUB)
  const [consented, setConsented] = useState<boolean | null>(null)
  const [hash, setHash] = useState(location.hash)
  const [setPw, setSetPw] = useState(ARRIVED_BY_LINK)
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const uid = session?.user.id
  useEffect(() => {
    setRole('')
    if (uid) db.from('profiles').select('role').eq('id', uid).single().then(({ data }) => setRole(data?.role ?? 'erro'))
  }, [uid])
  useEffect(() => {
    setAdmin(null); setBlocked(false)
    if (!uid) return
    db.rpc('is_admin').then(({ data }) => setAdmin(!!data))
    db.rpc('coach_is_active', { pid: uid }).then(({ data }) => setBlocked(data === false))
  }, [uid])
  useEffect(() => { const f = () => setHash(location.hash); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  useEffect(() => {
    setConsented(null)
    if (!uid || admin !== false) return
    db.from('consents').select('doc').eq('version', TERMS_VERSION).then(({ data }) => setConsented(!!data && ['termos', 'privacidade'].every(d => data.some(x => x.doc === d))))
  }, [uid, admin])
  if (/^#(termos|privacidade)$/.test(hash)) return <Legal doc={hash.slice(1) as 'termos' | 'privacidade'} />
  const loadSub = () => db.rpc('my_subscription').then(({ data }) => setSub(data ? { ...EMPTY_SUB, ...data } : EMPTY_SUB))
  useEffect(() => { if (role === 'personal') loadSub() }, [role])
  if (setPw) return <SetPassword onDone={() => setSetPw(false)} />
  if (!uid) return <Login />
  if (admin === null) return <p className="p-6">Carregando…</p>
  if (admin) return <Admin />
  if (consented === null) return <p className="p-6">Carregando…</p>
  if (!consented) return <Consent onDone={() => setConsented(true)} />
  if (!role) return <p className="p-6">Carregando…</p>
  if (blocked && role === 'personal') return <main className="app"><div className="topbar"><b className="n">Decillion</b><button onClick={() => db.auth.signOut()}>Sair</button></div>
    <div className="card"><h2 style={{ marginTop: 0 }}>Conta indisponível</h2><p className="m">Sua conta está suspensa ou com a assinatura vencida. Fale com a Decillion para regularizar. Seus dados continuam guardados.</p></div></main>
  return (
    <SubCtx.Provider value={{ sub, reload: loadSub }}><main className="app">
      <header className="topbar"><b className="n" style={{ fontSize: 20 }}>Decillion</b><button onClick={() => db.auth.signOut()}>Sair</button></header>
      {role === 'erro' && <p>Não foi possível carregar seu perfil. Entre novamente.</p>}
      {role === 'student' && <StudentHome />}
      {role === 'personal' && <>
        {tab === 'Início' ? <Dashboard go={id => { setFocus(id); setTab('Alunos') }} /> : tab === 'Alunos' ? <Students uid={uid} focus={focus} onFocusUsed={() => setFocus('')} /> : tab === 'Treinos' ? <Workouts uid={uid} /> : tab === 'Financeiro' ? (has(sub, 'financeiro') ? <Finance uid={uid} /> : <Locked feature="financeiro" />) : <Exercises uid={uid} />}
        <nav className="tabs">
          {['Início', 'Alunos', 'Treinos', 'Exercícios', 'Financeiro'].map(t => <button key={t} className={`flex-1 ${tab === t ? 'pri' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
        </nav>
      </>}
    </main></SubCtx.Provider>
  )
}
