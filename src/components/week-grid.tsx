import { CATS, DAYS, type ScheduleItem } from '@/lib/types'
import { colorOf, tmin } from '@/lib/trip'
import { DayWeather, useWeatherMap } from './weather-bits'

const PX = 56
export function WeekGrid({ items, onOpen }: { items: ScheduleItem[]; onOpen: (it: ScheduleItem) => void }) {
  let lo = 24 * 60, hi = 0
  for (const i of items) {
    const s = tmin(i.start)
    if (s == null) continue
    const e = Math.max(tmin(i.end) ?? s + 30, s + 30)
    lo = Math.min(lo, s); hi = Math.max(hi, e)
  }
  if (hi === 0) { lo = 8 * 60; hi = 20 * 60 }
  const h0 = Math.min(Math.floor(lo / 60), 8)
  const h1 = Math.max(Math.min(24, Math.ceil(hi / 60)), 21)
  const H = (h1 - h0) * PX
  const hours = Array.from({ length: h1 - h0 }, (_, k) => h0 + k)

  const weather = useWeatherMap()
  const cols = DAYS.map((d) => {
    const its = items.filter((i) => i.date === d.date && tmin(i.start) != null).map((i) => {
      const s = tmin(i.start)!
      return { i, s, e: Math.max(tmin(i.end) ?? s + 30, s + 30), l: 0, n: 1 }
    })
    const lanes: number[] = []
    for (const x of its) {
      let l = lanes.findIndex((end) => end <= x.s)
      if (l < 0) { l = lanes.length; lanes.push(0) }
      lanes[l] = x.e; x.l = l
    }
    for (const x of its) x.n = Math.max(1, ...its.filter((y) => y.s < x.e && y.e > x.s).map((y) => y.l + 1))
    return { d, its, und: items.filter((i) => i.date === d.date && tmin(i.start) == null) }
  })

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground">
        {CATS.map((c) => <span key={c} className="inline-flex items-center gap-1"><i className="size-2.5 rounded-[4px]" style={{ background: colorOf(c) }} />{c}</span>)}
      </div>
      <div className="no-scrollbar max-h-[calc(100dvh-15rem)] overflow-auto rounded-2xl border bg-card shadow-xs">
        <div className="grid min-w-[620px]" style={{ gridTemplateColumns: `48px repeat(${DAYS.length}, minmax(140px, 1fr))` }}>
          <div className="sticky top-0 left-0 z-30 border-b bg-card" />
          {DAYS.map((d) => (
            <div key={d.date} className="sticky top-0 z-20 border-b border-l bg-card/95 py-2 text-center backdrop-blur">
              <div className="text-sm font-bold">{d.label}</div>
              <div className="text-[11px] text-muted-foreground">{d.dow}요일</div>
              <DayWeather day={weather.map[d.date]} className="mt-0.5 justify-center text-[11px]" />
            </div>
          ))}
          <div className="sticky left-0 z-10 flex items-start justify-end border-b bg-card pt-2 pr-1.5 text-[10px] font-medium text-muted-foreground">미정</div>
          {cols.map((c) => (
            <div key={c.d.date} className="flex min-h-10 flex-col gap-1 border-b border-l bg-muted/30 p-1.5">
              {c.und.map((i) => (
                <button key={i.id} onClick={() => onOpen(i)} className="truncate rounded-lg px-2 py-1 text-left text-[11px] font-medium text-white" style={{ background: colorOf(i.cat) }}>
                  {i.title}{i.memo ? ` · ${i.memo.split(/[,.]/)[0]}` : ''}
                </button>
              ))}
            </div>
          ))}
          <div className="sticky left-0 z-10 bg-card" style={{ height: H }}>
            {hours.map((h, k) => (
              <div key={h} className="absolute right-1.5 text-[10px] text-muted-foreground tabular-nums" style={{ top: k * PX - 6 }}>{k === 0 ? '' : `${String(h).padStart(2, '0')}:00`}</div>
            ))}
          </div>
          {cols.map((c) => (
            <div key={c.d.date} className="relative border-l" style={{ height: H }}>
              {hours.map((h, k) => <div key={h} className="absolute inset-x-0 border-t border-border/60" style={{ top: k * PX }} />)}
              {c.its.map((x) => {
                const top = ((x.s - h0 * 60) / 60) * PX
                const ht = Math.max(26, ((x.e - x.s) / 60) * PX - 3)
                const w = 100 / x.n
                return (
                  <button key={x.i.id} onClick={() => onOpen(x.i)}
                    className="absolute overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight shadow-xs transition active:scale-[0.98]"
                    style={{ top: top + 1, height: ht, left: `calc(${x.l * w}% + 3px)`, width: `calc(${w}% - 6px)`,
                      background: `linear-gradient(color-mix(in oklch, ${colorOf(x.i.cat)} 16%, transparent), color-mix(in oklch, ${colorOf(x.i.cat)} 16%, transparent)), var(--card)`, borderColor: colorOf(x.i.cat) }}>
                    <div className="font-bold tabular-nums" style={{ color: colorOf(x.i.cat) }}>{x.i.start}{x.i.end ? `–${x.i.end}` : ''}</div>
                    <div className="font-semibold text-foreground">{x.i.title}</div>
                    {ht > 50 && x.i.place ? <div className="text-muted-foreground">{x.i.place}</div> : null}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 px-1 text-xs text-muted-foreground">블록을 누르면 고칠 수 있어요 · 옆으로 밀면 다른 날짜</p>
    </div>
  )
}
