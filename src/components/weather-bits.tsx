import { trip } from '@/lib/trip-config'
import { useWeather, wmoIcon, type WeatherDay } from '@/lib/live'
import { cn } from '@/lib/utils'

export function DayWeather({ day, className }: { day?: WeatherDay; className?: string }) {
  if (day?.available) {
    const ic = wmoIcon(day.wmo)
    return (
      <span className={cn('inline-flex items-center gap-1 text-[13px] tabular-nums', className)}>
        <span aria-hidden>{ic.emoji}</span>
        <span className="font-semibold">{Math.round(day.tMax!)}°/{Math.round(day.tMin!)}°</span>
        {day.rainProb != null ? <span className="text-muted-foreground">비 {day.rainProb}%</span> : null}
      </span>
    )
  }
  return null
}

export function WeatherStrip() {
  const { data, error } = useWeather()
  if (error && !data) return <p className="text-sm text-muted-foreground">날씨를 아직 못 불러왔어요.</p>
  if (!data) return <div className="h-24 animate-pulse rounded-2xl bg-muted" />
  const available = data.days.some(d => d.available)
  return (
    <div className="grid gap-2">
      <div className="flex items-end justify-between px-1">
        <h2 className="text-[15px] font-bold">{trip.city} 날씨</h2>
        <span className="text-[11px] text-muted-foreground">{available ? (data.mode === 'history' ? '과거 날씨' : '예보') + ' · Open-Meteo' : '정보 없음'}</span>
      </div>
      {!available && (
        <p className="px-1 text-[13px] leading-relaxed text-muted-foreground">
          {data.note}
        </p>
      )}
      <div className="grid grid-cols-4 gap-1.5">
        {data.days.map((d) => {
          const ic = d.available ? wmoIcon(d.wmo) : wmoIcon()
          const label = d.date.slice(5).replace('-', '/')
          return (
            <div key={d.date} className="rounded-2xl border bg-card px-1.5 py-2.5 text-center shadow-xs">
              <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
              <div className="mt-0.5 text-lg leading-none">{ic.emoji}</div>
              {d.available ? (
                <>
                  <div className="mt-1 text-[13px] font-bold tabular-nums">{Math.round(d.tMax!)}°/{Math.round(d.tMin!)}°</div>
                  <div className="text-[10px] text-muted-foreground tabular-nums">{d.rainProb == null ? ic.label : `비 ${d.rainProb}%`}</div>
                </>
              ) : (
                <div className="mt-1 text-xs text-muted-foreground">정보 없음</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function useWeatherMap() {
  const { data } = useWeather()
  const map: Record<string, WeatherDay> = {}
  for (const d of data?.days ?? []) map[d.date] = d
  return { map, data }
}
