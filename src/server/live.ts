import { BASE, DAYS, FOREIGN, trip } from '@/lib/trip-config'
import type { WeatherDay, WeatherPayload } from '@/lib/live'

const DATES = DAYS.map((d) => d.date)

function cfCache(): Cache | undefined {
  const c = caches as unknown as { default?: Cache }
  return c.default
}

async function cachedJson<T>(key: string, ttlSec: number, loader: () => Promise<T>): Promise<T> {
  const req = new Request('https://friend-trip.internal/cache/' + key)
  try {
    const cache = cfCache()
    const hit = cache && (await cache.match(req))
    if (hit) return (await hit.json()) as T
  } catch {
    /* caches.default may be missing in local dev */
  }
  const data = await loader()
  try {
    const cache = cfCache()
    if (cache) {
      const res = new Response(JSON.stringify(data), {
        headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttlSec}` },
      })
      await cache.put(req, res)
    }
  } catch {
    /* ignore */
  }
  return data
}

export async function getWeather(): Promise<WeatherPayload> {
  return cachedJson(`weather-${trip.center.lat}-${trip.center.lng}-${trip.start}-${trip.end}-${trip.timezone}`, 30 * 60, loadWeather)
}

async function loadWeather(): Promise<WeatherPayload> {
  const start = DATES[0]
  const end = DATES[DATES.length - 1]
  const historical = Date.parse(end) < Date.now() - 7 * 86400000
  const endpoint = historical ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast'
  const url =
    `${endpoint}?latitude=${trip.center.lat}&longitude=${trip.center.lng}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    (historical ? '' : ',precipitation_probability_max') +
    `&timezone=${encodeURIComponent(trip.timezone)}&start_date=${start}&end_date=${end}`
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' } })
    if (!r.ok) throw new Error('open-meteo ' + r.status)
    const j = (await r.json()) as {
      daily?: {
        time?: string[]
        weather_code?: number[]
        temperature_2m_max?: number[]
        temperature_2m_min?: number[]
        precipitation_probability_max?: number[]
      }
    }
    const times = j.daily?.time ?? []
    const days: WeatherDay[] = DATES.map((date) => {
      const i = times.indexOf(date)
      if (i < 0) return { date, available: false }
      const tMax = j.daily?.temperature_2m_max?.[i]
      const tMin = j.daily?.temperature_2m_min?.[i]
      if (typeof tMax !== 'number' || typeof tMin !== 'number') return { date, available: false }
      return {
        date,
        available: true,
        tMax,
        tMin,
        rainProb: typeof j.daily?.precipitation_probability_max?.[i] === 'number' ? j.daily!.precipitation_probability_max![i] : undefined,
        wmo: typeof j.daily?.weather_code?.[i] === 'number' ? j.daily!.weather_code![i] : undefined,
      }
    })
    const any = days.some((d) => d.available)
    return {
      timezone: trip.timezone,
      fetchedAt: new Date().toISOString(),
      mode: !any ? 'unavailable' : historical ? 'history' : 'forecast',
      source: any ? 'https://open-meteo.com/' : undefined,
      days,
      note: any
        ? undefined
        : '여행 날짜의 날씨 정보가 없어요.',
    }
  } catch {
    return {
      timezone: trip.timezone,
      fetchedAt: new Date().toISOString(),
      mode: 'unavailable',
      days: DATES.map((date) => ({ date, available: false })),
      note: '여행 날짜의 날씨를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.',
    }
  }
}

export type FxPayload = {
  ok: boolean
  perUnit: number | null
  per100: number | null
  base: string
  quote: string
  source?: string
  sourceLabel?: string
  updatedAt?: string
  fetchedAt: string
  error?: string
}

export async function getFx(): Promise<FxPayload> {
  return cachedJson(`fx-${FOREIGN}-${BASE}`, 60 * 60, loadFx)
}

async function loadFx(): Promise<FxPayload> {
  const fetchedAt = new Date().toISOString()
  try {
    const r = await fetch(`https://open.er-api.com/v6/latest/${FOREIGN}`, { headers: { accept: 'application/json' } })
    if (!r.ok) throw new Error('fx ' + r.status)
    const j = (await r.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string; time_last_update_unix?: number }
    const perUnit = j.rates?.[BASE]
    if (j.result !== 'success' || typeof perUnit !== 'number' || !(perUnit > 0)) throw new Error('no exchange rate')
    return {
      ok: true,
      perUnit,
      per100: Number((perUnit * 100).toPrecision(7)),
      base: FOREIGN,
      quote: BASE,
      source: `https://open.er-api.com/v6/latest/${FOREIGN}`,
      sourceLabel: 'open.er-api.com (ExchangeRate-API)',
      updatedAt: j.time_last_update_utc,
      fetchedAt,
    }
  } catch (e) {
    return {
      ok: false,
      perUnit: null,
      per100: null,
      base: FOREIGN,
      quote: BASE,
      fetchedAt,
      error: e instanceof Error ? e.message : '환율을 불러오지 못했어요',
    }
  }
}
