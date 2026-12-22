import { trip } from '@/lib/trip-config'
import {
  areaFromText,
  categoryFromText,
  distanceLabel,
  extractMapsFromText,
  haversineM,
  HOTEL,
  inSearchArea,
  isAllowedMapsUrl,
  mapsSearchUrl,
  nameVariants,
  SEARCH_BOX,
  parseMapsUrl,
} from '@/lib/geo'

const OSM_UA = 'friend-trip-starter/1.0'
const GOOGLE_UA =
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

type Stamp = { t: number; ip: string }
const calls: Stamp[] = []
let lastNominatim = 0
let nominatimChain = Promise.resolve()

function prune(now: number) {
  const cut = now - 5 * 60_000
  while (calls.length && calls[0].t < cut) calls.shift()
}

export function rateLimit(ip: string): string | null {
  const now = Date.now()
  prune(now)
  const mine = calls.filter((c) => c.ip === ip)
  if (mine.length >= 24) return '조금 뒤에 다시 찾아 주세요'
  calls.push({ t: now, ip })
  return null
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function nominatimGate<T>(fn: () => Promise<T>): Promise<T> {
  let run!: () => void
  const prev = nominatimChain
  nominatimChain = new Promise<void>((res) => {
    run = res
  })
  await prev
  try {
    const gap = 1100 - (Date.now() - lastNominatim)
    if (gap > 0) await wait(gap)
    lastNominatim = Date.now()
    return await fn()
  } finally {
    run()
  }
}

function isUsefulMapsUrl(url: string) {
  if (!isAllowedMapsUrl(url)) return false
  const p = parseMapsUrl(url)
  return !!(p && (p.name || p.address || p.lat != null))
}

async function followGoogle(start: string): Promise<string> {
  let current = start
  let lastUseful = isUsefulMapsUrl(start) ? start : ''
  for (let i = 0; i < 6; i++) {
    if (!isAllowedMapsUrl(current)) {
      if (lastUseful) return lastUseful
      throw new Error('구글 지도 링크만 가져올 수 있어요')
    }
    const res = await fetch(current, {
      method: 'GET',
      redirect: 'manual',
      headers: { 'user-agent': GOOGLE_UA, 'accept-language': 'ko,ja;q=0.9,en;q=0.8', accept: 'text/html' },
      signal: AbortSignal.timeout(8000),
    })
    const loc = res.headers.get('location')
    if (loc && res.status >= 300 && res.status < 400) {
      const next = new URL(loc, current).toString()
      if (isUsefulMapsUrl(next)) return next
      if (isAllowedMapsUrl(next)) {
        current = next
        continue
      }
      if (lastUseful) return lastUseful
      throw new Error('구글 지도 링크만 가져올 수 있어요')
    }
    const host = new URL(current).hostname
    if ((host === 'maps.app.goo.gl' || host === 'goo.gl') && res.status === 200) {
      const text = (await res.text()).slice(0, 80_000)
      const found = text.match(/https:\/\/(?:www\.)?(?:google\.(?:com|co\.jp|co\.kr)|maps\.google\.(?:com|co\.jp))\/maps\/[^"'<\s]+/)
      if (found && isUsefulMapsUrl(found[0])) return found[0]
    }
    return lastUseful || current
  }
  return lastUseful || current
}

export type PlaceHit = {
  name: string
  nameJa?: string
  address: string
  area: string
  category: string
  lat: number
  lng: number
  distanceM: number
  distanceLabel: string
  googleMapsUrl: string
  source: 'link' | 'photon' | 'nominatim'
}

function pack(name: string, address: string, lat: number, lng: number, source: PlaceHit['source'], nameJa?: string, categoryHint?: string): PlaceHit | null {
  if (!inSearchArea(lat, lng)) return null
  const area = areaFromText(name, address)
  const category = categoryFromText(name, nameJa, categoryHint, address)
  return {
    name: name.trim(),
    nameJa: nameJa?.trim() || undefined,
    address: address.trim(),
    area,
    category,
    lat,
    lng,
    distanceM: Math.round(haversineM(HOTEL, { lat, lng })),
    distanceLabel: distanceLabel(lat, lng),
    googleMapsUrl: mapsSearchUrl(name, address, lat, lng),
    source,
  }
}

type PhotonFeature = {
  geometry?: { coordinates?: number[] }
  properties?: {
    name?: string
    street?: string
    housenumber?: string
    postcode?: string
    city?: string
    district?: string
    county?: string
    state?: string
    country?: string
    osm_value?: string
  }
}

function photonAddress(p: PhotonFeature['properties']) {
  if (!p) return ''
  const street = [p.street, p.housenumber].filter(Boolean).join(' ')
  return [street, p.district, p.city, p.state, p.postcode].filter(Boolean).join(', ')
}

async function searchPhoton(q: string): Promise<PlaceHit[]> {
  const u = new URL('https://photon.komoot.io/api/')
  u.searchParams.set('q', q)
  u.searchParams.set('lat', String(HOTEL.lat))
  u.searchParams.set('lon', String(HOTEL.lng))
  u.searchParams.set('limit', '8')
  u.searchParams.set('lang', 'default')
  const res = await fetch(u, {
    headers: { 'user-agent': OSM_UA, accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) return []
  const data = (await res.json()) as { features?: PhotonFeature[] }
  const out: PlaceHit[] = []
  for (const f of data.features ?? []) {
    const [lng, lat] = f.geometry?.coordinates ?? []
    const name = f.properties?.name
    if (typeof lat !== 'number' || typeof lng !== 'number' || !name) continue
    const hit = pack(name, photonAddress(f.properties), lat, lng, 'photon', /[\u3040-\u30ff\u4e00-\u9faf]/.test(name) ? name : undefined, f.properties?.osm_value)
    if (hit) out.push(hit)
  }
  return out
}

type NomHit = {
  lat: string
  lon: string
  name?: string
  display_name?: string
  address?: Record<string, string>
  type?: string
  class?: string
}

function nomAddress(r: NomHit) {
  const a = r.address ?? {}
  const street = [a.road, a.neighbourhood, a.quarter].filter(Boolean).join(' ')
  const house = a.house_number
  const bits = [street && house ? `${street} ${house}` : street || house, a.suburb, a.city_district, a.city, a.province || a.state, a.postcode].filter(Boolean)
  return bits.join(', ') || (r.display_name ?? '')
}

async function searchNominatim(q: string): Promise<PlaceHit[]> {
  return nominatimGate(async () => {
    const u = new URL('https://nominatim.openstreetmap.org/search')
    u.searchParams.set('q', q)
    u.searchParams.set('format', 'jsonv2')
    u.searchParams.set('limit', '8')
    u.searchParams.set('addressdetails', '1')
    u.searchParams.set('accept-language', 'ko,ja,en')
    u.searchParams.set('countrycodes', trip.countryCode)
    u.searchParams.set('viewbox', `${SEARCH_BOX.west},${SEARCH_BOX.north},${SEARCH_BOX.east},${SEARCH_BOX.south}`)
    const res = await fetch(u, {
      headers: { 'user-agent': OSM_UA, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return []
    const data = (await res.json()) as NomHit[]
    const out: PlaceHit[] = []
    for (const r of data ?? []) {
      const lat = Number(r.lat), lng = Number(r.lon)
      const name = r.name || r.display_name?.split(',')[0] || ''
      if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
      const hit = pack(name, nomAddress(r), lat, lng, 'nominatim', /[\u3040-\u30ff\u4e00-\u9faf]/.test(name) ? name : undefined, r.type)
      if (hit) out.push(hit)
    }
    return out
  })
}

function mergeHits(lists: PlaceHit[][]): PlaceHit[] {
  const out: PlaceHit[] = []
  const seen = new Set<string>()
  for (const list of lists) {
    for (const h of list) {
      const key = `${h.lat.toFixed(5)},${h.lng.toFixed(5)}|${h.name.replace(/\s+/g, '')}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push(h)
    }
  }
  out.sort((a, b) => a.distanceM - b.distanceM)
  return out.slice(0, 10)
}

export async function searchPlaces(q: string): Promise<PlaceHit[]> {
  const query = q.trim().slice(0, 80)
  if (query.length < 2) return []
  for (const v of nameVariants(query)) {
    const results = await Promise.allSettled([searchPhoton(v), searchNominatim(v)])
    const lists = results.map((r) => (r.status === 'fulfilled' ? r.value : []))
    const merged = mergeHits(lists)
    if (merged.length) return merged
  }
  return []
}

export async function resolvePlace(text: string): Promise<{ place?: PlaceHit; warning?: string; rawUrl?: string }> {
  const extracted = extractMapsFromText(text)
  if (!extracted.url) return { warning: '구글 지도 링크를 찾지 못했어요. maps.app.goo.gl 또는 google.com/maps 주소를 붙여 넣어 주세요.' }
  let finalUrl = extracted.url
  let followWarning = ''
  try {
    finalUrl = await followGoogle(extracted.url)
  } catch (e) {
    followWarning = e instanceof Error ? e.message : '링크를 열지 못했어요.'
  }
  const parsed = parseMapsUrl(finalUrl) ?? parseMapsUrl(extracted.url) ?? { googleMapsUrl: extracted.url }
  const name = (extracted.nameFromText || parsed.name || '').trim()
  const address = (extracted.addressFromText || parsed.address || '').trim()
  let lat = parsed.lat
  let lng = parsed.lng

  if ((lat == null || lng == null) && (name || address)) {
    const tries = nameVariants(name || address)
    if (name) for (const v of nameVariants(`${name} 大阪`)) if (!tries.includes(v)) tries.push(v)
    let best: PlaceHit | undefined
    for (const q of tries) {
      best = (await searchPlaces(q))[0]
      if (best) break
    }
    if (best) {
      lat = best.lat
      lng = best.lng
      const place = pack(name || best.name, address || best.address, lat, lng, 'link', best.nameJa, best.category)
      if (place) {
        place.googleMapsUrl = extracted.url
        return { place, rawUrl: extracted.url }
      }
    }
  }

  if (typeof lat === 'number' && typeof lng === 'number') {
    const place = pack(name || '이름 없는 장소', address, lat, lng, 'link')
    if (place) {
      place.googleMapsUrl = extracted.url
      return { place, rawUrl: extracted.url }
    }
    return { warning: trip.city + ' 근처 좌표가 아니라서 후보로 넣기 어려워요. 이름 검색을 써 주세요.', rawUrl: extracted.url }
  }

  if (name) {
    const place: PlaceHit = {
      name,
      address,
      area: areaFromText(name, address),
      category: categoryFromText(name),
      lat: NaN,
      lng: NaN,
      distanceM: 0,
      distanceLabel: '',
      googleMapsUrl: extracted.url,
      source: 'link',
    }
    return { place, warning: '좌표는 못 찾았어요. 이름은 채웠으니 확인하고 저장하거나, 이름 검색으로 같은 집을 찾아 보세요.', rawUrl: extracted.url }
  }

  return { warning: '링크는 열었지만 가게 정보를 못 읽었어요. 이름 검색을 써 주세요.', rawUrl: extracted.url }
}

export function clientIp(request: Request) {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}
