import { useEffect, useState } from 'react'

export default function InstallHint() {
  const [evt, setEvt] = useState<any>(null)
  const [gone, setGone] = useState(() => localStorage.getItem('nx-install-hide') === '1')
  useEffect(() => { const f = (e: Event) => { e.preventDefault(); setEvt(e) }; window.addEventListener('beforeinstallprompt', f); return () => window.removeEventListener('beforeinstallprompt', f) }, [])
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  if (gone || standalone || (!evt && !ios)) return null
  const hide = () => { localStorage.setItem('nx-install-hide', '1'); setGone(true) }
  return <div className="card stack">
    <b>Instale o NEXFIT no celular</b>
    <p className="m">{ios ? 'No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".' : 'Abra seus treinos direto da tela inicial, como um aplicativo.'}</p>
    <div className="row">{evt && <button className="pri" onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null) }}>Instalar</button>}<button onClick={hide}>Agora não</button></div>
  </div>
}
