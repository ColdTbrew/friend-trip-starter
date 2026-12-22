import { PEOPLE } from './trip-config'

export const SECTIONS = ['schedule', 'places', 'checklist', 'expenses', 'restaurants', 'packing', 'phrases', 'learn'] as const
export type SectionName = (typeof SECTIONS)[number]

export const CATS = ['이동', '항공', '숙소', '관광·식사', '기타'] as const
export type Cat = (typeof CATS)[number]
export { PEOPLE, DAYS } from './trip-config'
export type Person = (typeof PEOPLE)[number]

export type ScheduleItem = { id: string; date: string; start: string; end: string; title: string; cat: string; place: string; memo: string }
export type PlaceTag = '건축' | '규카츠' | '계절 행사' | (string & {})
export type Place = { id: string; name: string; memo: string; lat: number | ''; lng: number | ''; url: string; tag?: PlaceTag | ''; architect?: string }
export type CheckItem = { id: string; text: string; done: boolean }
export type ExpenseCat = '식사' | '교통' | '간식' | '쇼핑' | '입장' | '기타'
export const EXPENSE_CATS: ExpenseCat[] = ['식사', '교통', '간식', '쇼핑', '입장', '기타']
export type Expense = { id: string; item: string; amount: number; currency: string; rate: string; payer: Person; split: 'both' | Person; category?: ExpenseCat }

export type FoodVote = 'yes' | 'no'
export type FoodVoteItem = { id: string; votes: Partial<Record<Person, FoodVote>> }
export type CustomRestaurant = {
  id: string
  nameKo: string
  nameJa: string
  area: string
  category: string
  address?: string
  googleMapsUrl: string
  memo: string
  lat: number | ''
  lng: number | ''
  googleRating?: number | ''
  googleReviewCount?: number | ''
}

export type PackingItem = { id: string; person: Person; text: string; done: boolean }
export type PhraseItem = { id: string; ko: string; ja: string; reading: string }
export type LearnMark = { id: string; person: Person; phraseId: string; known: boolean }

export type SectionData = {
  schedule: { items: ScheduleItem[] }
  places: { items: Place[] }
  checklist: { items: CheckItem[] }
  expenses: { items: Expense[]; rate: string }
  restaurants: { items: FoodVoteItem[]; custom: CustomRestaurant[] }
  packing: { items: PackingItem[] }
  phrases: { items: PhraseItem[] }
  learn: { items: LearnMark[] }
}
export type Section<K extends SectionName> = { data: SectionData[K]; updatedAt: number }
export type AllSections = { [K in SectionName]: Section<K> }

