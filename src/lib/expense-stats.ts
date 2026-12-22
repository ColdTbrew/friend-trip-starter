import type { Expense, SectionData } from './types'
import { DAYS, FOREIGN, PEOPLE } from './trip-config'
import { balances, baseScale, shares, toBase } from './trip'

export const STAT_CATS = ['항공', '숙소', '교통', '식사', '카페·간식', '편의점', '관광·입장료', '쇼핑·기타'] as const
export type StatCat = (typeof STAT_CATS)[number]

export const STAT_COLORS: Record<StatCat, string> = {
  항공: '#3b82f6',
  숙소: '#8b5cf6',
  교통: '#06b6d4',
  식사: '#f97316',
  '카페·간식': '#ec4899',
  편의점: '#84cc16',
  '관광·입장료': '#eab308',
  '쇼핑·기타': '#a1a1aa',
}

export const STAT_EMOJI: Record<StatCat, string> = {
  항공: '✈️', 숙소: '🏨', 교통: '🚌', 식사: '🍜', '카페·간식': '☕', 편의점: '🏪', '관광·입장료': '🏯', '쇼핑·기타': '🛍️',
}

// 이름 키워드로 분류해요. 앞에 있는 규칙이 먼저 맞아요.
const RULES: { cat: StatCat; re: RegExp }[] = [
  { cat: '항공', re: /항공|비행기|flight|airline/i },
  { cat: '숙소', re: /숙소|호텔|료칸|게스트하우스|에어비앤비|hotel/i },
  { cat: '편의점', re: /로손|세븐일레븐|세븐|패밀리마트|편의점|미니스톱|lawson|7-?eleven|familymart/i },
  { cat: '카페·간식', re: /카페|커피|coffee|cafe|말차|소프트|추로스|츄러스|멜론빵|자판기|디저트|아이스크림|붕어빵|빵|도넛|브라우니|스타벅스|케이크/i },
  { cat: '관광·입장료', re: /입장료|입장권|관람료|티켓|오사카성|기요미즈데라|전망대|박물관|미술관|수족관|유니버설|USJ|투어|패스권/i },
  { cat: '교통', re: /버스|수수료|전철|지하철|기차|열차|신칸센|택시|교통|JR|난카이|라피트|하루카|이코카|ICOCA|주유|렌터카|페리/i },
  { cat: '식사', re: /식사|아침|점심|저녁|야식|마루가메|우동|오코노미야키|타코야키|규카츠|규동|카레|스시|초밥|스시로|어묵|오뎅|김밥|라멘|라면|이자카야|돈카츠|돈까스|야키니쿠|고기|식당|레스토랑|밥/i },
  { cat: '쇼핑·기타', re: /쇼핑|기념품|드럭스토어|약국|돈키|의류|유니클로/i },
]

const STORED: Record<string, StatCat> = { 식사: '식사', 교통: '교통', 간식: '카페·간식', 쇼핑: '쇼핑·기타', 입장: '관광·입장료' }

/** 항목 이름으로 사용 영역을 정해요. 이름으로 못 정하면 빠른 입력 때 고른 분류(있으면)를 쓰고, 그래도 없으면 쇼핑·기타. */
export function categorize(e: Pick<Expense, 'item' | 'category'>): StatCat {
  const name = e.item || ''
  for (const r of RULES) if (r.re.test(name)) return r.cat
  if (e.category && STORED[e.category]) return STORED[e.category]
  return '쇼핑·기타'
}

/** "5/1 점심 …" → "5/1". 날짜가 없으면 여행 전 예약. */
export function dayOf(item: string): string {
  const m = /^\s*(\d{1,2})\/(\d{1,2})(?=\D|$)/.exec(item || '')
  return m ? `${Number(m[1])}/${Number(m[2])}` : '여행 전'
}

export type StatRow = { e: Expense; converted: number | null; cat: StatCat; day: string; bear: Record<string, number> }

export function buildStats(ex: SectionData['expenses'], livePer100?: number | null) {
  const rows: StatRow[] = ex.items.map((e) => {
    const converted = toBase(e, ex, livePer100)
    const bear = shares(e, converted ?? 0)
    return { e, converted, cat: categorize(e), day: dayOf(e.item), bear }
  })
  const counted = rows.filter((r) => r.converted != null)
  const total = counted.reduce((a, r) => a + (r.converted as number), 0)
  const cats = STAT_CATS.map((cat) => {
    const items = rows.filter((r) => r.cat === cat)
    const sum = items.reduce((a, r) => a + (r.converted ?? 0), 0)
    const bear = balances()
    for (const r of items) { for (const p of PEOPLE) bear[p] += r.bear[p] }
    return { cat, items, total: sum, share: total ? (sum / total) * 100 : 0, count: items.length, bear }
  }).filter((c) => c.count > 0).sort((a, b) => b.total - a.total)
  const bear = balances()
  const paid = balances()
  for (const r of counted) {
    for (const p of PEOPLE) bear[p] += r.bear[p]
    paid[r.e.payer] = (paid[r.e.payer] || 0) + (r.converted as number)
  }
  const dayKeys = [...new Set(rows.map(r => r.day))].sort((a, b) => {
    if (a === '여행 전' || b === '여행 전') return a === '여행 전' ? -1 : 1
    const i = DAYS.findIndex(d => d.label === a)
    const j = DAYS.findIndex(d => d.label === b)
    if (i === -1 && j === -1) return a.localeCompare(b, 'ko', { numeric: true })
    return i === -1 ? 1 : j === -1 ? -1 : i - j
  })
  const days = dayKeys.map((day) => {
    const items = rows.filter((r) => r.day === day)
    const sum = items.reduce((a, r) => a + (r.converted ?? 0), 0)
    return { day, total: sum, count: items.length, share: total ? (sum / total) * 100 : 0 }
  })
  const rates = new Set<number>()
  let anyItemRate = false
  for (const r of counted) {
    if (r.e.currency !== FOREIGN) continue
    const v = Number(r.e.rate || ex.rate || livePer100 || 0)
    if (r.e.rate) anyItemRate = true
    if (v) rates.add(v)
  }
  return { rows, total, cats, bear, paid, days, missing: rows.length - counted.length, rates: [...rates], anyItemRate, count: rows.length }
}

/** 반올림한 표시값이 합계의 반올림값과 딱 맞도록 최대잉여법으로 나눠요 (원 단위 반올림 오차 방지). */
export function roundParts(parts: number[], total = parts.reduce((a, b) => a + b, 0)): number[] {
  parts = parts.map(value => value * baseScale)
  const target = Math.round(total * baseScale)
  const floors = parts.map((p) => Math.floor(p))
  let rest = target - floors.reduce((a, b) => a + b, 0)
  const order = parts.map((p, i) => [p - Math.floor(p), i] as const).sort((a, b) => b[0] - a[0])
  const out = floors.slice()
  for (let k = 0; rest > 0 && k < order.length; k++, rest--) out[order[k][1]]++
  for (let k = order.length - 1; rest < 0 && k >= 0; k--, rest++) out[order[k][1]]--
  return out.map(value => value / baseScale)
}

// ───────── 화면용 도우미 (내역 목록·통계 공통) ─────────

export const PERSON_COLORS: Record<string, string> = { [PEOPLE[0]]: '#f43f5e', [PEOPLE[1]]: '#0ea5e9' }
const DOW = Object.fromEntries(DAYS.map(d => [d.label, d.dow]))
export const dayLabel = (day: string) => (day === '여행 전' ? '여행 전 · 날짜 없음' : DOW[day] ? day + ' (' + DOW[day] + ')' : day)

export type Chip = { text: string; person?: string }

export function describeExpense(e: Pick<Expense, 'item' | 'payer' | 'split'>) {
  let t = (e.item || '').replace(/^\s*\d{1,2}\/\d{1,2}\s*/, '')
  const notes: string[] = []
  t = t.replace(/\(([^)]*)\)/g, (_m, inner: string) => {
    for (const p of inner.split(/,\s+/).map((x) => x.trim()).filter(Boolean)) notes.push(p)
    return ' '
  })
  t = t.replace(/\s+/g, ' ').trim()
  const chips: Chip[] = e.split === 'both'
    ? [{ text: e.payer + ' 결제', person: e.payer }, { text: '반반' }]
    : e.split === e.payer
      ? [{ text: e.payer + ' 각자', person: e.payer }]
      : [{ text: e.payer + ' 결제', person: e.payer }, { text: e.split + ' 부담', person: e.split }]
  return { title: t || e.item, note: notes.join(' · '), chips }
}

