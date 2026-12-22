import { BASE, FOREIGN, PEOPLE } from './trip-config'
import type { Expense, ScheduleItem, SectionData } from './types'

export const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random()).replace(/-/g, '').slice(0, 10)
const baseFormat = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: BASE })
const foreignFormat = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: FOREIGN })
export const baseScale = 10 ** (baseFormat.resolvedOptions().maximumFractionDigits ?? 0)
export const roundBase = (n: number) => Math.round(n * baseScale) / baseScale
export const formatBase = (n: number) => BASE === 'KRW' ? Math.round(n).toLocaleString('ko-KR') + '원' : baseFormat.format(n)
export const formatForeign = (n: number) => foreignFormat.format(n)
export const balances = (): Record<string, number> => Object.fromEntries(PEOPLE.map(p => [p, 0]))

export function shares(e: Expense, value: number) {
  const result = balances()
  if (e.split === 'both') {
    for (const person of PEOPLE) result[person] = value / PEOPLE.length
  } else result[e.split] = value
  return result
}
export const tmin = (t?: string) => {
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export function toBase(e: Expense, ex: SectionData['expenses'], livePer100?: number | null): number | null {
  const a = Number(e.amount) || 0
  if (e.currency !== FOREIGN) return a
  const r = Number(e.rate || ex.rate || livePer100 || 0)
  if (!(r > 0) || !Number.isFinite(r)) return null
  return (a * r) / 100
}

export function settlement(ex: SectionData['expenses'], livePer100?: number | null) {
  const paid = balances()
  const owe = balances()
  let missing = 0
  let total = 0
  for (const e of ex.items) {
    const v = toBase(e, ex, livePer100)
    if (v == null) { missing++; continue }
    total += v
    paid[e.payer] = (paid[e.payer] || 0) + v
    const parts = shares(e, v)
    for (const p of PEOPLE) owe[p] += parts[p]
  }
  const [first, second] = PEOPLE
  const bal = paid[second] - owe[second]
  return { paid, owe, total, missing, from: bal < 0 ? second : first, to: bal < 0 ? first : second, amt: roundBase(Math.abs(bal)) }
}

export function sortSchedule(items: ScheduleItem[]) {
  return items.slice().sort((a, b) => a.date.localeCompare(b.date) || (tmin(a.start) ?? 9999) - (tmin(b.start) ?? 9999))
}

export function ago(ts: number, now = Date.now()) {
  if (!ts || ts < 10) return ''
  const s = Math.round((now - ts) / 1000)
  if (s < 10) return '방금'
  if (s < 60) return `${s}초 전`
  if (s < 3600) return `${Math.round(s / 60)}분 전`
  if (s < 86400) return `${Math.round(s / 3600)}시간 전`
  return new Date(ts).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })
}

export const catColor: Record<string, string> = {
  이동: 'var(--c-move)', 항공: 'var(--c-air)', 숙소: 'var(--c-stay)', '관광·식사': 'var(--c-fun)', 기타: 'var(--c-etc)',
}
export const colorOf = (c: string) => catColor[c] ?? catColor['기타']
