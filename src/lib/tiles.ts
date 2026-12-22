import { trip } from './trip-config'
/** OpenFreeMap offline packs. ToS (2026-11-24): each user-started download ≤ 3000 tiles and ≤ 50 MB, ≤ 4 parallel requests, unique User-Agent. */

export const OFM_ORIGIN = 'https://tiles.openfreemap.org'
export const OFM_UA = 'friend-trip-offline/1.0'
export const TILE_CACHE = 'friend-trip-tiles-v1'
export const MAX_TILES = 3000
export const MAX_BYTES = 50 * 1024 * 1024
export const MAX_PARALLEL = 4

export type BBox = { west: number; south: number; east: number; north: number; zmin: number; zmax: number; name: string }

const { center, airport, hotel } = trip
export const PACK_AREAS: BBox[] = [
  { name: 'center', west: center.lng - 0.1, south: center.lat - 0.065, east: center.lng + 0.1, north: center.lat + 0.065, zmin: 12, zmax: 14 },
  { name: 'region', west: center.lng - 0.5, south: center.lat - 0.5, east: center.lng + 0.5, north: center.lat + 0.5, zmin: 0, zmax: 11 },
]

export const STYLE_URLS = [
  `${OFM_ORIGIN}/styles/positron`,
  `${OFM_ORIGIN}/styles/dark`,
  `${OFM_ORIGIN}/backup_planet`,
]

export const SPRITE_URLS = [
  `${OFM_ORIGIN}/sprites/ofm_f384/ofm.json`,
  `${OFM_ORIGIN}/sprites/ofm_f384/ofm.png`,
  `${OFM_ORIGIN}/sprites/ofm_f384/ofm@2x.json`,
  `${OFM_ORIGIN}/sprites/ofm_f384/ofm@2x.png`,
]

export const FONT_STACKS = ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']

function lon2x(lon: number, z: number) {
  return Math.floor((lon + 180) / 360 * 2 ** z)
}
function lat2y(lat: number, z: number) {
  const c = Math.min(Math.max(lat, -85.05112878), 85.05112878)
  const r = (c * Math.PI) / 180
  return Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * 2 ** z)
}

export function tilesForBbox(b: BBox): [number, number, number][] {
  const out: [number, number, number][] = []
  for (let z = b.zmin; z <= b.zmax; z++) {
    const x0 = lon2x(b.west, z), x1 = lon2x(b.east, z)
    let y0 = lat2y(b.north, z), y1 = lat2y(b.south, z)
    if (y0 > y1) [y0, y1] = [y1, y0]
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([z, x, y])
  }
  return out
}

export function tilesForLine(lon1: number, lat1: number, lon2: number, lat2: number, padKm: number, zmin: number, zmax: number): [number, number, number][] {
  const mid = (lat1 + lat2) / 2
  const dlat = padKm / 111
  const dlon = padKm / (111 * Math.cos((mid * Math.PI) / 180))
  const seen = new Set<string>()
  const out: [number, number, number][] = []
  for (let i = 0; i <= 50; i++) {
    const t = i / 50
    const lon = lon1 + (lon2 - lon1) * t
    const lat = lat1 + (lat2 - lat1) * t
    for (const p of tilesForBbox({ name: '', west: lon - dlon, south: lat - dlat, east: lon + dlon, north: lat + dlat, zmin, zmax })) {
      const k = p.join('/')
      if (!seen.has(k)) { seen.add(k); out.push(p) }
    }
  }
  return out
}

export function packTiles(): [number, number, number][] {
  const seen = new Set<string>()
  const out: [number, number, number][] = []
  const add = (xs: [number, number, number][]) => {
    for (const p of xs) {
      const k = p.join('/')
      if (!seen.has(k)) { seen.add(k); out.push(p) }
    }
  }
  for (const a of PACK_AREAS) add(tilesForBbox(a))
  add(tilesForLine(hotel.lng, hotel.lat, airport.lng, airport.lat, 5, 12, 14))
  return out
}

function rangesBetween(from: number, to: number): string[] {
  const ranges: string[] = []
  for (let i = from & ~255; i <= to; i += 256) ranges.push(`${i}-${i + 255}`)
  return ranges
}

/** Latin, punctuation, kana — needed for labels, relatively small. */
export function glyphUrlsEssential(): string[] {
  const rs = [...rangesBetween(0, 1023), ...rangesBetween(0x2000, 0x30ff), ...rangesBetween(0xff00, 0xffef)]
  const out: string[] = []
  for (const f of FONT_STACKS) {
    const enc = encodeURIComponent(f)
    for (const r of rs) out.push(`${OFM_ORIGIN}/fonts/${enc}/${r}.pbf`)
  }
  return out
}

/** CJK ideographs, downloaded only if the 50 MB budget remains. */
export function glyphUrlsCjk(): string[] {
  const rs = rangesBetween(0x4e00, 0x9fff)
  const out: string[] = []
  for (const f of FONT_STACKS) {
    const enc = encodeURIComponent(f)
    for (const r of rs) out.push(`${OFM_ORIGIN}/fonts/${enc}/${r}.pbf`)
  }
  return out
}

export function glyphUrls(): string[] { return [...glyphUrlsEssential(), ...glyphUrlsCjk()] }

export function neRasterTiles(): string[] {
  // Low-zoom Natural Earth background around the destination.
  const b: BBox = { name: 'ne', west: center.lng - 5, south: center.lat - 5, east: center.lng + 5, north: center.lat + 5, zmin: 0, zmax: 6 }
  return tilesForBbox(b).map(([z, x, y]) => `${OFM_ORIGIN}/natural_earth/ne2sr/${z}/${x}/${y}.png`)
}

export function ofmAllowed(raw: string): string | null {
  let u: URL
  try { u = new URL(raw) } catch { return null }
  if (u.protocol !== 'https:' || u.hostname !== 'tiles.openfreemap.org' || u.username || u.password) return null
  const ok = /^\/(styles|backup_planet|planet|fonts|sprites|natural_earth)\b/.test(u.pathname)
  return ok ? u.href : null
}
