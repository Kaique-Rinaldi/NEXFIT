// Service worker do NEXFIT: deixa o app instalável e abrir rápido. Dados do Supabase NUNCA são guardados aqui.
const V = 'nexfit-v1'
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(['/']))); self.skipWaiting() })
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  if (r.mode === 'navigate') {  // página: sempre tenta a rede primeiro, para o aluno nunca ficar com versão velha
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(k => k.put('/', c)); return res }).catch(() => caches.match('/')))
    return
  }
  if (/^\/(assets|exercicios|icons)\//.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(k => k.put(r, c)); return res })))
  }
})
