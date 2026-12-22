import { trip } from './trip-config'
import { glyphUrlsCjk, glyphUrlsEssential, MAX_BYTES, MAX_PARALLEL, MAX_TILES, neRasterTiles, OFM_ORIGIN, packTiles, SPRITE_URLS, STYLE_URLS, TILE_CACHE } from './tiles'

export const LAST_SYNC_KEY = 'friend-trip-last-sync'
export const SNAP_KEY = 'friend-trip-snapshot'
export const TILE_STAT_KEY = 'friend-trip-tiles-stat'

export function readLastSync(): number | null {
  const n = Number(localStorage.getItem(LAST_SYNC_KEY) || '')
  return Number.isFinite(n) && n > 0 ? n : null
}

export function writeLastSync(at: number) {
  localStorage.setItem(LAST_SYNC_KEY, String(at))
}

export function formatSyncTime(at: number) {
  const d = new Date(at)
  const now = new Date()
  const same = d.toLocaleDateString('ko-KR', { timeZone: trip.timezone }) === now.toLocaleDateString('ko-KR', { timeZone: trip.timezone })
  const hm = d.toLocaleTimeString('ko-KR', { timeZone: trip.timezone, hour: '2-digit', minute: '2-digit', hour12: false })
  if (same) return hm
  const md = d.toLocaleDateString('ko-KR', { timeZone: trip.timezone, month: 'numeric', day: 'numeric' })
  return `${md} ${hm}`
}

function reloadOnce(key: string) {
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch { return }
  location.reload()
}

export function registerOffline() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.addEventListener('controllerchange', () => reloadOnce('friend-trip-sw-reload-v1'))
  const watchStyles = () => {
    for (const el of document.querySelectorAll('link[rel="stylesheet"]')) {
      const link = el as HTMLLinkElement
      if (!link.href.startsWith(location.origin)) continue
      link.addEventListener('error', () => reloadOnce('friend-trip-css-reload-v1'))
    }
    // Already-failed sheet (Safari can fire error before this runs).
    requestAnimationFrame(() => {
      const ours = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => (l as HTMLLinkElement).href.includes('/assets/')) as HTMLLinkElement | undefined
      if (!ours) return
      try {
        if (ours.sheet == null) reloadOnce('friend-trip-css-reload-v1')
      } catch {
        reloadOnce('friend-trip-css-reload-v1')
      }
    })
  }
  const watchScripts = () => {
    for (const el of document.querySelectorAll('script[src]')) {
      const s = el as HTMLScriptElement
      if (!s.src.startsWith(location.origin) || !s.src.includes('/assets/')) continue
      s.addEventListener('error', () => reloadOnce('friend-trip-js-reload-v1'))
    }
  }
  const onReady = () => {
    watchStyles()
    watchScripts()
    navigator.serviceWorker.register('/sw.js?v=v1', { updateViaCache: 'none' }).then((reg) => {
      void reg.update()
    }).catch(() => {})
  }
  if (document.readyState === 'complete') onReady()
  else window.addEventListener('load', onReady, { once: true })
}

export type TileProgress = {
  done: number
  total: number
  bytes: number
  phase: string
  error?: string
  finished?: boolean
}

async function tileTemplate(): Promise<string> {
  const r = await fetch('/api/ofm?u=' + encodeURIComponent(`${OFM_ORIGIN}/backup_planet`))
  if (!r.ok) throw new Error('타일 목록을 못 불러왔어요')
  const j = await r.json() as { tiles?: string[] }
  const t = j.tiles?.[0]
  if (!t || !t.includes('{z}')) throw new Error('타일 주소가 없어요')
  return t
}

async function cachePut(url: string, res: Response, bytes: number) {
  const c = await caches.open(TILE_CACHE)
  const h = new Headers(res.headers)
  h.set('access-control-allow-origin', '*')
  await c.put(url, new Response(await res.arrayBuffer(), { status: 200, headers: h }))
  return bytes
}

export async function downloadTiles(onProg: (p: TileProgress) => void, signal?: AbortSignal) {
  const tmpl = await tileTemplate()
  const zxy = packTiles()
  const tileUrls = zxy.map(([z, x, y]) => tmpl.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)))
  const all = [...STYLE_URLS, ...SPRITE_URLS, ...neRasterTiles(), ...tileUrls, ...glyphUrlsEssential(), ...glyphUrlsCjk()]
  const total = Math.min(all.length, MAX_TILES)
  const list = all.slice(0, total)
  let done = 0
  let bytes = 0
  let capped = false
  const cache = await caches.open(TILE_CACHE)
  const queue = list.slice()
  const worker = async () => {
    while (queue.length) {
      if (signal?.aborted) throw new Error('취소했어요')
      if (capped || bytes >= MAX_BYTES) return
      const url = queue.shift()!
      const hit = await cache.match(url)
      if (hit) {
        const n = Number(hit.headers.get('content-length')) || (await hit.clone().arrayBuffer()).byteLength
        bytes += n
        done++
        onProg({ done, total, bytes, phase: '이미 받은 타일' })
        continue
      }
      let attempt = 0
      while (true) {
        attempt++
        const r = await fetch('/api/ofm?u=' + encodeURIComponent(url), { signal })
        if (r.status === 404) { done++; onProg({ done, total, bytes, phase: '받는 중' }); break }
        if (r.status === 429 && attempt < 5) {
          await new Promise((res) => setTimeout(res, 500 * attempt * attempt))
          continue
        }
        if (!r.ok) throw new Error(`받기 실패 (${r.status})`)
        const buf = await r.arrayBuffer()
        if (bytes + buf.byteLength > MAX_BYTES) {
          capped = true
          onProg({ done, total, bytes, phase: '용량 한도', finished: true, error: 'OpenFreeMap 약관 50MB에서 멈췄어요. 지도는 받아 두었고, 일부 글씨 파일은 건너뛰었어요.' })
          return
        }
        const h = new Headers(r.headers)
        h.set('access-control-allow-origin', '*')
        h.set('content-length', String(buf.byteLength))
        await cache.put(url, new Response(buf, { status: 200, headers: h }))
        bytes += buf.byteLength
        done++
        onProg({ done, total, bytes, phase: '받는 중' })
        break
      }
    }
  }
  onProg({ done: 0, total, bytes: 0, phase: '시작' })
  await Promise.all(Array.from({ length: MAX_PARALLEL }, () => worker()))
  const stat = { bytes, tiles: done, at: Date.now(), capped }
  localStorage.setItem(TILE_STAT_KEY, JSON.stringify(stat))
  onProg({
    done, total, bytes, phase: '완료', finished: true,
    error: capped ? 'OpenFreeMap 약관 50MB에서 멈췄어요. 지도는 받아 두었고, 일부 글씨 파일은 건너뛰었어요.' : undefined,
  })
  return stat
}

export async function tileCacheStats(): Promise<{ bytes: number; entries: number }> {
  const c = await caches.open(TILE_CACHE)
  const keys = await c.keys()
  let bytes = 0
  for (const k of keys) {
    const r = await c.match(k)
    if (!r) continue
    const n = Number(r.headers.get('content-length'))
    bytes += Number.isFinite(n) && n > 0 ? n : (await r.clone().arrayBuffer()).byteLength
  }
  return { bytes, entries: keys.length }
}
