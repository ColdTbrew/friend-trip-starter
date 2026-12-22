import { trip } from './trip-config'

export const HOTEL = trip.hotel
const { lat, lng } = trip.center
export const SEARCH_BOX = { south: lat - 0.3, north: lat + 0.3, west: lng - 0.35, east: lng + 0.35 }

const AREA_RULES: [RegExp, string][] = [
  [/道頓堀|도톤보리|Dotonbori|Dotombori/i, '도톤보리'],
  [/宗右衛門|소에몬|Souemon/i, '소에몬초'],
  [/新世界|신세카이|Shinsekai/i, '신세카이'],
  [/心斎橋|신사이바시|Shinsaibashi/i, '신사이바시'],
  [/梅田|우메다|Umeda/i, '우메다'],
  [/鶴橋|츠루하시|Tsuruhashi/i, '츠루하시'],
  [/森ノ宮|森之宮|모리노미야|Morinomiya/i, '모리노미야'],
  [/日本橋|닛폰바시|Nipponbashi/i, '닛폰바시'],
  [/千日前|센니치|Sennichimae/i, '난바·센니치마에'],
  [/難波|난바|Namba|Nanba/i, '난바'],
  [/関西空港|간사이공항|Kansai Airport|\bKIX\b/i, '간사이공항'],
  [/大阪城|오사카성|Osaka Castle/i, '오사카성'],
]

const CAT_RULES: [RegExp, string][] = [
  [/라멘|ラーメン|ramen|一蘭|금룡|金龍/i, '라멘'],
  [/오코노미|お好み|okonomi/i, '오코노미야키'],
  [/타코야키|たこ焼|takoyaki/i, '타코야키'],
  [/쿠시카츠|串カツ|kushikatsu/i, '쿠시카츠'],
  [/회전초밥|回転寿司|kaiten/i, '회전초밥'],
  [/초밥|寿司|sushi/i, '스시'],
  [/우동|うどん|udon/i, '우동'],
  [/야키니쿠|焼肉|yakiniku/i, '야키니쿠'],
  [/이자카야|居酒屋|izakaya/i, '이자카야·해산물'],
  [/카페|カフェ|cafe|coffee|파르페|スイーツ|디저트/i, '카페·디저트'],
]

export function inSearchArea(lat: number, lng: number) {
  return lat >= SEARCH_BOX.south && lat <= SEARCH_BOX.north && lng >= SEARCH_BOX.west && lng <= SEARCH_BOX.east
}

export function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000
  const toR = (d: number) => (d * Math.PI) / 180
  const dLat = toR(b.lat - a.lat)
  const dLng = toR(b.lng - a.lng)
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)))
}

export function distanceLabel(lat: number, lng: number) {
  const m = haversineM(HOTEL, { lat, lng })
  const walk = Math.max(1, Math.round(m / 80))
  if (m < 1000) return `직선 약 ${Math.round(m)}m · 도보 약 ${walk}분`
  return `직선 약 ${(m / 1000).toFixed(1)}km · 도보 약 ${walk}분`
}

export function areaFromText(...parts: (string | undefined)[]) {
  const s = parts.filter(Boolean).join(' ')
  for (const [re, label] of AREA_RULES) if (re.test(s)) return label
  return ''
}

export function categoryFromText(...parts: (string | undefined)[]) {
  const s = parts.filter(Boolean).join(' ')
  for (const [re, label] of CAT_RULES) if (re.test(s)) return label
  return ''
}

export function mapsSearchUrl(name: string, address?: string, lat?: number, lng?: number) {
  const q = [name, address].map((x) => x?.trim()).filter(Boolean).join(' ')
  if (q) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
  if (typeof lat === 'number' && typeof lng === 'number') return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
  return ''
}

const MAPS_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'www.google.com',
  'google.com',
  'maps.google.com',
  'www.google.co.jp',
  'google.co.jp',
  'maps.google.co.jp',
  'www.google.co.kr',
  'google.co.kr',
  'maps.google.co.kr',
])

export function isAllowedMapsUrl(raw: string) {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    if (!MAPS_HOSTS.has(u.hostname)) return false
    if (u.hostname === 'goo.gl' && !u.pathname.startsWith('/maps')) return false
    if (u.hostname.includes('google.') && u.hostname !== 'maps.app.goo.gl') {
      const p = u.pathname
      if (!(p.startsWith('/maps') || p === '/url' || p.startsWith('/url/') || p === '/maps')) return false
    }
    return true
  } catch {
    return false
  }
}

const URL_RE = /https?:\/\/[^\s<>"']+/gi

export function extractMapsFromText(text: string): { url?: string; nameFromText?: string; addressFromText?: string } {
  const raw = text.replace(/\u00a0/g, ' ').trim()
  if (!raw) return {}
  let url: string | undefined
  for (const m of raw.match(URL_RE) ?? []) {
    const cleaned = m.replace(/[),.;]+$/g, '')
    if (isAllowedMapsUrl(cleaned)) {
      url = cleaned
      break
    }
  }
  const lines = raw.split(/\s*[\n\r]+\s*/).map((l) => l.trim()).filter(Boolean)
  const useful = lines.filter((l) => {
    if (/^https?:\/\//i.test(l)) return false
    if (/^[★☆⭐·•\s\d,.]+$/.test(l)) return false
    if (/google\s*maps|구글 지도/i.test(l) && l.length < 20) return false
    return l.length >= 2
  })
  const nameFromText = useful[0]?.replace(/\s+/g, ' ')
  const addressFromText = useful.slice(1).find((l) =>
    /\d|丁目|Chome|府|区|市|大阪|Osaka|〒/.test(l),
  )
  return { url, nameFromText, addressFromText }
}

export type ParsedMaps = {
  name?: string
  address?: string
  lat?: number
  lng?: number
  placeId?: string
  cid?: string
  googleMapsUrl: string
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '))
  } catch {
    return s.replace(/\+/g, ' ')
  }
}

function num(s: string | undefined) {
  if (!s) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}

/** Split "이치란 도톤보리점 별관 1 Chome-4-16 Dotonbori, ..." into name + address. */
export function splitNameAddress(raw: string): { name?: string; address?: string } {
  const s = raw.replace(/\s+/g, ' ').trim()
  if (!s) return {}
  const re =
    /^(.*?)\s+(\d+(?:-\d+)*\s+Chome\b.*|\d+丁目.*|大阪府.*|〒\s*\d{3}.*|[0-9]+(?:-[0-9]+)+[^\d].*(?:Osaka|大阪).*)$/u
  const m = s.match(re)
  if (m) return { name: m[1].trim(), address: m[2].trim() }
  const jp = s.match(/^(.*?)\s+(大阪府[\s\S]+)$/u)
  if (jp) return { name: jp[1].trim(), address: jp[2].trim() }
  return { name: s }
}

export function parseMapsUrl(raw: string): ParsedMaps | null {
  if (!isAllowedMapsUrl(raw)) return null
  const u = new URL(raw)
  const out: ParsedMaps = { googleMapsUrl: raw }
  const blob = `${u.pathname}?${u.search}${u.hash}`

  const bang = blob.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
  if (bang) {
    out.lat = num(bang[1])
    out.lng = num(bang[2])
  }
  const at = blob.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (at && out.lat == null) {
    out.lat = num(at[1])
    out.lng = num(at[2])
  }

  const qLat = u.searchParams.get('q') || u.searchParams.get('query') || ''
  const qll = qLat.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/)
  if (qll && out.lat == null) {
    out.lat = num(qll[1])
    out.lng = num(qll[2])
  }

  const placeId = u.searchParams.get('query_place_id') || u.searchParams.get('placeid')
  if (placeId) out.placeId = placeId

  const cidParam = u.searchParams.get('cid')
  if (cidParam) out.cid = cidParam
  const fid = blob.match(/!1s(0x[0-9a-fA-F]+):(0x[0-9a-fA-F]+)/)
  if (fid && !out.cid) {
    try {
      out.cid = BigInt(fid[2]).toString()
    } catch {
      /* ignore */
    }
  }

  const placePath = u.pathname.match(/\/maps\/place\/([^/]+)/)
  if (placePath) {
    const decoded = safeDecode(placePath[1])
    const core = decoded.split('/@')[0]
    const split = splitNameAddress(core)
    out.name = split.name
    out.address = split.address
  }

  if (!out.name && qLat && !qll) {
    const split = splitNameAddress(safeDecode(qLat))
    out.name = split.name
    out.address = split.address ?? out.address
  }

  return out
}

/** Shorter aliases so OSM can match names like "이치란 도톤보리점 별관". */
export function nameVariants(name: string): string[] {
  const out: string[] = []
  const add = (s?: string) => {
    const v = (s ?? '').replace(/\s+/g, ' ').trim()
    if (v.length >= 2 && !out.includes(v)) out.push(v)
  }
  add(name)
  add(name.replace(/(점\s*)?(별관|본점|총본점|지점)$/u, ''))
  add(name.replace(/(店\s*)?(別館|本店|総本店|支店)$/u, ''))
  add(name.replace(/점\S*/g, ' ').replace(/(별관|본점|총본점)/g, ' '))
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) add(parts.slice(0, 2).join(' '))
  return out
}
