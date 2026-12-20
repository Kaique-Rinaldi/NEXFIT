import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from './lib/supabase'
import Login from './pages/Login'
import Students from './pages/Students'
import Exercises from './pages/Exercises'
import Workouts from './pages/Workouts'
import Dashboard from './pages/Dashboard'
import StudentHome from './pages/StudentHome'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState('')
  const [tab, setTab] = useState('Início')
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
  if (!uid) return <Login />
  if (!role) return <p className="p-6">Carregando…</p>
  return (
    <main className="app">
      <header className="topbar"><b className="n" style={{ fontSize: 20 }}>Decillion</b><button onClick={() => db.auth.signOut()}>Sair</button></header>
      {role === 'erro' && <p>Não foi possível carregar seu perfil. Entre novamente.</p>}
      {role === 'student' && <StudentHome />}
      {role === 'personal' && <>
        {tab === 'Início' ? <Dashboard /> : tab === 'Alunos' ? <Students uid={uid} /> : tab === 'Treinos' ? <Workouts uid={uid} /> : <Exercises uid={uid} />}
        <nav className="tabs">
          {['Início', 'Alunos', 'Treinos', 'Exercícios'].map(t => <button key={t} className={`flex-1 ${tab === t ? 'pri' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
        </nav>
      </>}
    </main>
  )
}
