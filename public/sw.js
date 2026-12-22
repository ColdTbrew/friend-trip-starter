/* friend-trip service worker v1
   Never cache Access redirects / login HTML as the app or as CSS/JS. */
const VERSION = 'v1'
const APP = 'friend-trip-app-' + VERSION
const DATA = 'friend-trip-data-v1'
const TILES = 'friend-trip-tiles-v1'
const OFM = 'tiles.openfreemap.org'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  // Only public icons (no Access). Do not cache.add() protected HTML/CSS/JS — that follows
  // Access 302s and can store the login page under a .css URL.
  e.waitUntil((async () => {
    const c = await caches.open(APP)
    for (const u of ['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/site.webmanifest']) {
      try {
        const r = await fetch(u, { credentials: 'same-origin' })
        if (isValidAsset(r, u)) await c.put(u, r)
      } catch {}
    }
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = new Set([APP, DATA, TILES])
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => !keep.has(k) && k.startsWith('friend-trip-')).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', (e) => {
  const d = e.data
  if (d && d.type === 'precache' && Array.isArray(d.urls)) {
    e.waitUntil((async () => {
      const c = await caches.open(APP)
      for (const u of d.urls) {
        try {
          const r = await fetch(u, { credentials: 'include' })
          const path = new URL(u, self.location.origin).pathname
          if (path === '/' || path === '') {
            if (r.ok && r.status === 200 && !(await looksLikeLoginHtml(r))) await c.put(new Request('/'), r)
          } else if (isValidAsset(r, path)) {
            await c.put(u, r)
          }
        } catch {}
      }
    })())
  }
})

function isAuthMiss(r) {
  if (!r) return true
  if (r.type === 'opaqueredirect') return true
  if (r.status === 401 || r.status === 403) return true
  if (r.status >= 300 && r.status < 400) return true
  return false
}

async function looksLikeLoginHtml(r) {
  const ct = r.headers.get('content-type') || ''
  if (!ct.includes('text/html')) return false
  try {
    const t = await r.clone().text()
    return /cloudflareaccess\.com|cf-access|로그인이 필요해요|Sign in to continue|302 Found/i.test(t)
  } catch {
    return true
  }
}

function expectedType(pathname) {
  if (pathname.endsWith('.css')) return /text\/css/
  if (pathname.endsWith('.js')) return /javascript|ecmascript/
  if (pathname.endsWith('.png')) return /image\/png/
  if (pathname.endsWith('.svg')) return /image\/svg/
  if (pathname.endsWith('.ico')) return /image\/|icon/
  if (pathname.endsWith('.webmanifest') || pathname.endsWith('.json')) return /json|manifest/
  if (pathname.endsWith('.woff2') || pathname.endsWith('.woff')) return /font|woff/
  if (pathname.startsWith('/assets/')) return /javascript|ecmascript|text\/css|image|font|wasm/
  return null
}

function isValidAsset(r, pathname) {
  if (!r || r.type === 'opaqueredirect' || r.status !== 200) return false
  const ct = (r.headers.get('content-type') || '').toLowerCase()
  if (ct.includes('text/html')) return false
  const exp = expectedType(pathname)
  if (exp && !exp.test(ct)) return false
  return true
}

function withCacheHeaders(r, reason, at) {
  const h = new Headers(r.headers)
  h.set('X-Trip-Cache', '1')
  h.set('X-Trip-Cache-Reason', reason)
  if (at) h.set('X-Trip-Cache-At', at)
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h })
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)

  // Ticket images are cached in IndexedDB from the page (has Access cookies).
  // Do not intercept /api/tickets — iOS SW fetches may omit the cookie and cache a 302.
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/tickets')) return

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (url.origin === self.location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_serverFn'))) {
      event.respondWith((async () => {
        try {
          const r = await fetch(req)
          if (isAuthMiss(r) || (r.ok && await looksLikeLoginHtml(r))) {
            return new Response(JSON.stringify({ error: 'login required' }), { status: 401, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
          }
          return r
        } catch {
          return new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'content-type': 'application/json', 'X-Trip-Cache-Reason': 'offline' } })
        }
      })())
    }
    return
  }

  if (url.hostname === OFM) {
    event.respondWith(ofmFetch(req))
    return
  }
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/api/calendar.ics' || url.pathname.startsWith('/api/ofm') || url.pathname.startsWith('/cdn-cgi/')) return

  if (url.pathname.startsWith('/api/data')) {
    event.respondWith(dataFetch(req))
    return
  }

  // Do not intercept /assets/* (or other hashed static files) while online.
  // iOS Safari service-worker fetches often omit the Cloudflare Access cookie, so
  // JS modules come back as a 302 login page and the app never hydrates (tabs
  // look fine from SSR but do not click). Immutable HTTP cache still covers offline.
  if (url.pathname.startsWith('/assets/') || /\.(js|css|png|ico|svg|webmanifest|woff2?)$/.test(url.pathname)) {
    return
  }

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(pageFetch(req))
  }
})

async function ofmFetch(req) {
  const hit = await caches.match(req, { cacheName: TILES })
  if (hit) return hit
  try {
    const r = await fetch(req)
    if (r.ok && r.status === 200 && !(r.headers.get('content-type') || '').includes('text/html')) {
      const c = await caches.open(TILES)
      c.put(req, r.clone()).catch(() => {})
    }
    return r
  } catch {
    return hit || new Response('offline', { status: 503 })
  }
}

async function dataFetch(req) {
  const cacheReq = new Request(new URL(req.url).pathname, { method: 'GET' })
  try {
    const r = await fetch(req, { cache: 'no-store', credentials: 'include' })
    const ct = r.headers.get('content-type') || ''
    if (isAuthMiss(r) || await looksLikeLoginHtml(r) || !ct.includes('application/json')) {
      const hit = await caches.match(cacheReq, { cacheName: DATA })
      if (hit) return withCacheHeaders(hit, 'auth', hit.headers.get('X-Trip-Sync-At') || '')
      return r
    }
    if (r.ok && r.status === 200) {
      const at = String(Date.now())
      const buf = await r.clone().arrayBuffer()
      const h = new Headers(r.headers)
      h.set('X-Trip-Sync-At', at)
      const stored = new Response(buf, { status: 200, headers: h })
      const c = await caches.open(DATA)
      await c.put(cacheReq, stored.clone())
      return new Response(buf, { status: 200, headers: r.headers })
    }
    throw new Error('bad')
  } catch {
    const hit = await caches.match(cacheReq, { cacheName: DATA })
    if (hit) return withCacheHeaders(hit, 'offline', hit.headers.get('X-Trip-Sync-At') || '')
    return new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'content-type': 'application/json' } })
  }
}

async function pageFetch(req) {
  try {
    const r = await fetch(req, { credentials: 'include' })
    if (r.ok && r.status === 200 && (r.headers.get('content-type') || '').includes('text/html') && !(await looksLikeLoginHtml(r))) {
      const c = await caches.open(APP)
      c.put(new Request('/'), r.clone()).catch(() => {})
      return r
    }
    const hit = await caches.match(new Request('/'), { cacheName: APP })
    if (hit && hit.status === 200 && !(await looksLikeLoginHtml(hit))) return hit
    return r
  } catch {
    const hit = await caches.match(new Request('/'), { cacheName: APP })
    if (hit && hit.status === 200 && !(await looksLikeLoginHtml(hit))) return hit
    return new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>오프라인</title><body style="font-family:sans-serif;padding:40px;text-align:center"><h2>오프라인이에요</h2><p>한 번 로그인한 뒤 열어 두면, 다음부터는 저장해 둔 일정을 볼 수 있어요.</p>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } })
  }
}
