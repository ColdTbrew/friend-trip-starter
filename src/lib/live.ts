import * as React from 'react'
import type { Place, ScheduleItem } from './types'
import { tmin } from './trip'

import { trip, DAYS } from './trip-config'

export const TRIP_DATES = DAYS.map(d => d.date)
export const PREVIEW_KEY = 'friend-trip-preview-day'

export type WeatherDay = {
  date: string
  available: boolean
  tMax?: number
  tMin?: number
  rainProb?: number
  wmo?: number
}
export type WeatherPayload = {
  timezone: string
  fetchedAt: string
  mode: 'forecast' | 'history' | 'unavailable'
  source?: string
  days: WeatherDay[]
  note?: string
}
export type FxPayload = {
  ok: boolean
  perUnit: number | null
  per100: number | null
  sourceLabel?: string
  updatedAt?: string
  fetchedAt: string
  error?: string
}

export function wmoIcon(code?: number): { emoji: string; label: string } {
  if (code == null) return { emoji: '🌡️', label: '예보 없음' }
  if (code === 0) return { emoji: '☀️', label: '맑음' }
  if (code <= 3) return { emoji: '⛅', label: code === 1 ? '대체로 맑음' : code === 2 ? '구름 조금' : '흐림' }
  if (code === 45 || code === 48) return { emoji: '🌫️', label: '안개' }
  if (code >= 51 && code <= 57) return { emoji: '🌦️', label: '이슬비' }
  if (code >= 61 && code <= 67) return { emoji: '🌧️', label: '비' }
  if (code >= 71 && code <= 77) return { emoji: '🌨️', label: '눈' }
  if (code >= 80 && code <= 82) return { emoji: '🌦️', label: '소나기' }
  if (code >= 85 && code <= 86) return { emoji: '🌨️', label: '눈' }
  if (code >= 95) return { emoji: '⛈️', label: '뇌우' }
  return { emoji: '☁️', label: '구름' }
}

export function localNow(now = Date.now()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: trip.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const p = Object.fromEntries(fmt.formatToParts(new Date(now)).filter((x) => x.type !== 'literal').map((x) => [x.type, x.value]))
  const date = `${p.year}-${p.month}-${p.day}`
  const time = `${p.hour}:${p.minute}`
  return { date, time, minutes: Number(p.hour) * 60 + Number(p.minute) }
}

export function isTripDate(date: string) {
  return (TRIP_DATES as readonly string[]).includes(date)
}

const PreviewCtx = React.createContext<{ preview: string | null; setPreview: (d: string | null) => void }>({
  preview: null, setPreview: () => {},
})

export function PreviewDayProvider({ children }: { children: React.ReactNode }) {
  const [preview, setPreviewState] = React.useState<string | null>(null)
  React.useEffect(() => {
    const q = new URLSearchParams(location.search).get('preview')
    if (q && isTripDate(q)) { setPreviewState(q); return }
    const v = localStorage.getItem(PREVIEW_KEY)
    if (v && isTripDate(v)) setPreviewState(v)
  }, [])
  const setPreview = (d: string | null) => {
    setPreviewState(d)
    if (d && isTripDate(d)) localStorage.setItem(PREVIEW_KEY, d)
    else localStorage.removeItem(PREVIEW_KEY)
  }
  return React.createElement(PreviewCtx.Provider, { value: { preview, setPreview } }, children)
}

export function usePreviewDay() {
  return React.useContext(PreviewCtx)
}

export function tripClock(preview: string | null, now = Date.now()) {
  const live = localNow(now)
  const liveInTrip = isTripDate(live.date)
  const viewDate = liveInTrip ? live.date : preview && isTripDate(preview) ? preview : live.date
  const inView = isTripDate(viewDate)
  return { live, liveInTrip, viewDate, inView, previewing: !liveInTrip && inView }
}

export function findNowNext(items: ScheduleItem[], date: string, minutes: number) {
  const its = items
    .filter((i) => i.date === date)
    .slice()
    .sort((a, b) => (tmin(a.start) ?? 9999) - (tmin(b.start) ?? 9999))
  const current = its.find((i) => {
    const s = tmin(i.start)
    if (s == null) return false
    const e = tmin(i.end) ?? s + 30
    return s <= minutes && minutes < e
  })
  const next = its.find((i) => {
    const s = tmin(i.start)
    return s != null && s > minutes
  })
  return { current, next, all: its }
}

export function countdownLabel(targetMin: number, nowMin: number) {
  const d = targetMin - nowMin
  if (d <= 0) return '지금'
  const h = Math.floor(d / 60)
  const m = d % 60
  if (h <= 0) return `${m}분 뒤`
  return `${h}시간 ${m}분 뒤`
}

export function transitUrl(dest: string) {
  const q = dest.trim()
  if (!q) return ''
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=transit`
}

export function destForItem(it: ScheduleItem, places: Place[]) {
  const place = it.place?.trim() || ''
  const last = place.split(/→/).pop()?.trim() || place
  const hit = places.find((p) => last && (p.name.includes(last) || last.includes(p.name) || (p.memo && last.includes(p.memo))))
  if (hit) {
    if (typeof hit.lat === 'number' && typeof hit.lng === 'number') return `${hit.lat},${hit.lng}`
    if (hit.url) return hit.url
    return hit.name
  }
  if (/숙소|호텔/.test(last) || /숙소|호텔/.test(it.title)) {
    return trip.hotel.address
  }
  return last || it.title
}

const jsonMem = new Map<string, unknown>()

export function useJson<T>(url: string) {
  const [data, setData] = React.useState<T | null>(() => (jsonMem.get(url) as T) ?? null)
  const [error, setError] = React.useState('')
  React.useEffect(() => {
    let alive = true
    fetch(url, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
      .then((j) => {
        jsonMem.set(url, j)
        if (alive) setData(j as T)
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : '불러오지 못했어요')
      })
    return () => {
      alive = false
    }
  }, [url])
  return { data, error }
}

export const useWeather = () => useJson<WeatherPayload>('/api/weather')
export const useFx = () => useJson<FxPayload>('/api/fx')
