import { DAYS, PEOPLE } from './trip-config'
import { formatForeign } from './trip'
import catalogJson from '@/data/restaurants.json'
import { distanceLabel } from './geo'
import type { CustomRestaurant, FoodVote, FoodVoteItem, Person, SectionData } from './types'

export type MenuItem = { name: string; price?: number | null; source?: string }
export type CatalogRestaurant = {
  id: string
  nameKo: string
  nameJa: string
  area: string
  category: string
  categoryEmoji: string
  address: string
  googleMapsUrl: string
  googlePlaceId?: string | null
  googleRating?: number | null
  googleReviewCount?: number | null
  tabelogScore?: number | null
  tabelogUrl?: string | null
  officialUrl?: string | null
  pricePerPerson?: { min?: number; max?: number; source?: string } | null
  menus: MenuItem[]
  hours: string
  hoursNote?: string
  closed?: string
  payment?: string
  reservation?: string
  reviewSummary: string
  bestDays: string[]
  bestDayNote?: string
  distanceFromHotel: string
  lat?: number | null
  lng?: number | null
  custom?: boolean
}

const sampleCards: (Omit<CatalogRestaurant, 'bestDays' | 'distanceFromHotel'> & { lat: number; lng: number })[] = catalogJson.items
export const CATALOG: CatalogRestaurant[] = sampleCards.map(r => ({
  bestDays: [], ...r, distanceFromHotel: distanceLabel(r.lat, r.lng),
}))

export type FoodCard = CatalogRestaurant & { custom?: boolean }

export function asFood(d: SectionData['restaurants']): { items: FoodVoteItem[]; custom: CustomRestaurant[] } {
  return { items: d?.items ?? [], custom: d?.custom ?? [] }
}

export function allCards(d: SectionData['restaurants']): FoodCard[] {
  const { custom } = asFood(d)
  const extra: FoodCard[] = custom.map((c) => {
    const lat = typeof c.lat === 'number' ? c.lat : null
    const lng = typeof c.lng === 'number' ? c.lng : null
    const rating = typeof c.googleRating === 'number' ? c.googleRating : null
    const reviews = typeof c.googleReviewCount === 'number' ? c.googleReviewCount : null
    return {
      id: c.id,
      nameKo: c.nameKo,
      nameJa: c.nameJa || '',
      area: c.area || '',
      category: c.category || '직접 추가',
      categoryEmoji: '✨',
      address: c.address || '',
      googleMapsUrl: c.googleMapsUrl || '',
      googleRating: rating,
      googleReviewCount: reviews,
      menus: [],
      hours: '',
      reviewSummary: c.memo || '',
      bestDays: [],
      distanceFromHotel: lat != null && lng != null ? distanceLabel(lat, lng) : '',
      lat,
      lng,
      custom: true,
    }
  })
  return [...CATALOG, ...extra]
}

export function votesOf(d: SectionData['restaurants'], id: string): FoodVoteItem['votes'] {
  return asFood(d).items.find((x) => x.id === id)?.votes ?? {}
}

export function setVote(d: SectionData['restaurants'], id: string, person: Person, vote: FoodVote | undefined) {
  const data = asFood(d)
  d.items = data.items
  d.custom = data.custom
  let row = d.items.find((x) => x.id === id)
  if (!row) {
    row = { id, votes: {} }
    d.items.push(row)
  }
  if (!vote) delete row.votes[person]
  else row.votes[person] = vote
}

export type FoodFilter = 'all' | 'meal' | 'cafe'
export const FOOD_FILTERS: { id: FoodFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'meal', label: '식사' },
  { id: 'cafe', label: '카페' },
]

export function isCafeCard(r: { category?: string; nameKo?: string }) {
  return /카페|커피|디저트|스페셜티|cafe|coffee/i.test(`${r.category ?? ''} ${r.nameKo ?? ''}`)
}

export function applyFilter(cards: FoodCard[], filter: FoodFilter): FoodCard[] {
  if (filter === 'all') return cards
  if (filter === 'meal') return cards.filter((c) => !isCafeCard(c))
  const xs = cards.filter(isCafeCard)
  const specialty = xs.filter((c) => /스페셜티|커피/.test(c.category) && !/디저트/.test(c.category))
  const rest = xs.filter((c) => !specialty.includes(c))
  return [...specialty, ...rest]
}

export type FoodBucket = 'match' | 'one' | 'no' | 'pending'

export function bucket(votes: FoodVoteItem['votes']): FoodBucket {
  const a = votes[PEOPLE[0]]
  const b = votes[PEOPLE[1]]
  if (a === 'yes' && b === 'yes') return 'match'
  if (a === 'no' && b === 'no') return 'no'
  if (a === 'yes' || b === 'yes') return 'one'
  if (a === 'no' || b === 'no') return 'no'
  return 'pending'
}

export const DAY_LABEL = Object.fromEntries(DAYS.map(day => [day.date, `${day.label}(${day.dow})`]))

export function priceLabel(r: FoodCard) {
  const p = r.pricePerPerson
  if (!p) return ''
  const fmt = formatForeign
  if (p.min && p.max && p.min !== p.max) return `${fmt(p.min)}–${fmt(p.max)}`
  if (p.max) return p.min ? fmt(p.max) : `~${fmt(p.max)}`
  if (p.min) return `${fmt(p.min)}~`
  return ''
}

export const VIBE: Record<string, { from: string; to: string }> = {
  오코노미야키: { from: 'from-rose-500', to: 'to-orange-400' },
  '네기야키·오코노미야키': { from: 'from-orange-500', to: 'to-amber-400' },
  타코야키: { from: 'from-amber-500', to: 'to-yellow-400' },
  쿠시카츠: { from: 'from-red-500', to: 'to-orange-400' },
  라멘: { from: 'from-yellow-600', to: 'to-red-500' },
  회전초밥: { from: 'from-sky-500', to: 'to-teal-400' },
  우동: { from: 'from-stone-500', to: 'to-amber-400' },
  카레우동: { from: 'from-amber-600', to: 'to-orange-400' },
  '요쇼쿠·카레': { from: 'from-teal-500', to: 'to-emerald-400' },
  '오므라이스·요쇼쿠': { from: 'from-cyan-500', to: 'to-sky-400' },
  '부만·중화': { from: 'from-lime-500', to: 'to-amber-400' },
  '카페·디저트': { from: 'from-pink-500', to: 'to-rose-400' },
  '카페/스페셜티 커피': { from: 'from-amber-800', to: 'to-orange-400' },
  야키니쿠: { from: 'from-rose-700', to: 'to-red-500' },
  '이자카야·해산물': { from: 'from-violet-500', to: 'to-indigo-400' },
}

export function vibe(cat: string) {
  return VIBE[cat] ?? { from: 'from-rose-500', to: 'to-orange-400' }
}
