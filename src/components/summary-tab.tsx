import * as React from 'react'
import { BedDouble, ChevronRight, ExternalLink, Languages, Luggage, MapPin, Plane, Shirt, TrainFront } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useTrip } from '@/lib/store'
import transport from '@/data/transport.json'
import { useTab } from './app-shell'
import { WeatherStrip } from './weather-bits'
import { DdayAndPreview, TodayCard } from './today-card'
import { CalDownload } from './cal-download'
import { tripClock, usePreviewDay } from '@/lib/live'
import { DAYS, flights, PEOPLE, trip } from '@/lib/trip-config'
import { formatForeign } from '@/lib/trip'

const { hotel } = trip
const HOTEL_MAP = `https://www.google.com/maps/search/?api=1&query=${hotel.lat},${hotel.lng}`

function useDday() {
  const [d, setD] = React.useState<number | null>(null)
  React.useEffect(() => {
    setD((Date.parse(trip.start) - Date.parse(tripClock(null).live.date)) / 86400000)
  }, [])
  return d
}

function FlightCard(p: {
  dir: string; airline: string; code: string; date: string; from: string; fromT: string; dep: string; to: string; toT: string; arr: string; bag: string; extra?: string; tone: string
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center gap-2 px-4 pt-4">
        <span className="flex size-8 items-center justify-center rounded-full text-white" style={{ background: p.tone }}>
          <Plane className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted-foreground">{p.dir} · {p.date}</div>
          <div className="font-semibold">{p.airline} <span className="text-muted-foreground">{p.code}</span></div>
        </div>
      </div>
      <div className="flex items-end justify-between px-4 pt-4 pb-3">
        <div>
          <div className="text-[28px] leading-none font-bold tracking-tight tabular-nums">{p.dep}</div>
          <div className="mt-1 text-sm font-medium">{p.from}</div>
          <div className="text-xs text-muted-foreground">{p.fromT}</div>
        </div>
        <div className="mb-6 flex flex-1 items-center gap-1 px-3 text-muted-foreground/60">
          <span className="h-px flex-1 border-t border-dashed border-current" />
          <Plane className="size-4" />
          <span className="h-px flex-1 border-t border-dashed border-current" />
        </div>
        <div className="text-right">
          <div className="text-[28px] leading-none font-bold tracking-tight tabular-nums">{p.arr}</div>
          <div className="mt-1 text-sm font-medium">{p.to}</div>
          <div className="text-xs text-muted-foreground">{p.toT}</div>
        </div>
      </div>
      <div className="relative border-t border-dashed px-4 py-3 text-sm">
        <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full bg-background" />
        <span className="absolute -top-2.5 -right-2.5 size-5 rounded-full bg-background" />
        <div className="flex items-center gap-2"><Luggage className="size-4 text-muted-foreground" /> {p.bag}</div>
        {p.extra ? <div className="mt-1 text-xs text-muted-foreground">{p.extra}</div> : null}
      </div>
    </Card>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <span className="w-16 shrink-0 text-muted-foreground">{k}</span>
      <span className="min-w-0 flex-1">{v}</span>
    </div>
  )
}

export function SummaryTab() {
  const { s } = useTrip()
  const { go } = useTab()
  const dday = useDday()
  const done = s.checklist.data.items.filter((i) => i.done).length
  const total = s.checklist.data.items.length
  const { preview } = usePreviewDay()
  const clock = tripClock(preview)
  const packItems = s.packing?.data.items ?? []
  const packDone = packItems.filter((i) => i.done).length

  return (
    <div className="grid gap-4">
      {(clock.liveInTrip || clock.previewing) ? <TodayCard /> : null}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500 via-rose-500 to-orange-400 p-5 text-white shadow-lg shadow-rose-500/20">
        <div className="pointer-events-none absolute -top-10 -right-8 size-44 rounded-full bg-white/15 blur-sm" />
        <div className="pointer-events-none absolute -right-2 -bottom-6 text-[96px] leading-none font-black tracking-tighter text-white/15 select-none">{trip.city}</div>
        <div className="relative">
          <div className="text-[13px] font-medium text-white/80">{trip.start} – {trip.end} · {DAYS.length - 1}박 {DAYS.length}일</div>
          <div className="mt-1 text-[34px] leading-tight font-extrabold tracking-tight">{trip.title}</div>
          <div className="text-sm text-white/90">{trip.subtitle}</div>
          <div className="mt-3 flex items-center gap-2">
            <Badge className="h-7 rounded-full bg-white px-3 text-sm font-bold text-rose-600 hover:bg-white">
              {dday == null ? 'D-day' : dday > 0 ? `D-${dday}` : dday === 0 ? 'D-DAY' : clock.liveInTrip ? '여행 중' : '여행 완료'}
            </Badge>
            <span className="text-sm text-white/90">{PEOPLE.join(' · ')}</span>
          </div>
          <div className="mt-3"><DdayAndPreview dday={dday} /></div>
          <div className="mt-4">
            <button onClick={() => go('check')} className="rounded-2xl bg-white/15 px-3 py-2.5 text-left backdrop-blur active:bg-white/25">
              <div className="text-[11px] text-white/80">준비</div>
              <div className="text-base font-bold">{done}/{total} 완료</div>
            </button>
          </div>
        </div>
      </section>

      <WeatherStrip />

      <div className="flex flex-wrap items-center gap-2">
        <CalDownload className="h-10 px-4" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => go('tools', 'learn')} className="text-left">
          <Card className="transition active:scale-[0.99]">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400"><Languages className="size-5" /></span>
              <div className="min-w-0">
                <div className="font-semibold">일본어 배우기</div>
                <div className="text-xs text-muted-foreground">인사말 · 카드 · 퀴즈</div>
              </div>
            </CardContent>
          </Card>
        </button>
        <button onClick={() => go('tools')} className="text-left">
          <Card className="transition active:scale-[0.99]">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400"><Languages className="size-5" /></span>
              <div className="min-w-0">
                <div className="font-semibold">일본어 · 택시</div>
                <div className="text-xs text-muted-foreground">큰 글씨 카드</div>
              </div>
            </CardContent>
          </Card>
        </button>
        <button onClick={() => go('check', 'packing')} className="text-left">
          <Card className="transition active:scale-[0.99]">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-700 dark:text-sky-400"><Shirt className="size-5" /></span>
              <div className="min-w-0">
                <div className="font-semibold">짐 챙기기</div>
                <div className="text-xs text-muted-foreground">{packItems.length ? `${packDone}/${packItems.length} 챙김` : '사람별 목록'}</div>
              </div>
            </CardContent>
          </Card>
        </button>
      </div>

      {flights.map(flight => <FlightCard key={flight.dir} {...flight} />)}

      <Card className="gap-3">
        <CardContent className="grid gap-1">
          <div className="mb-1 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-stay/15 text-stay"><BedDouble className="size-5" /></span>
            <div className="min-w-0">
              <div className="font-semibold">{hotel.name}</div>
              <div className="text-xs text-muted-foreground">{hotel.room}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 py-1">
            <div className="rounded-xl bg-muted px-3 py-2"><div className="text-[11px] text-muted-foreground">체크인</div><div className="font-semibold">{DAYS[0].label} {hotel.checkIn}~</div></div>
            <div className="rounded-xl bg-muted px-3 py-2"><div className="text-[11px] text-muted-foreground">체크아웃</div><div className="font-semibold">{DAYS.at(-1)?.label} ~{hotel.checkOut}</div></div>
          </div>
          <Row k="주소" v={hotel.address} />
          <Row k="가까운 역" v={hotel.station} />
          <Button asChild variant="outline" className="mt-2 h-11">
            <a href={HOTEL_MAP} target="_blank" rel="noopener"><MapPin /> 구글 지도에서 열기 <ExternalLink className="ml-auto opacity-60" /></a>
          </Button>
        </CardContent>
      </Card>

      <button onClick={() => go('schedule', 'access')} className="text-left">
        <Card className="transition active:scale-[0.99]">
          <CardContent className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-fun/15 text-fun"><TrainFront className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground">{trip.airport.name} ↔ 숙소</div>
              <div className="font-semibold">{transport.rec}</div>
              <div className="text-xs text-muted-foreground">1인 {formatForeign(transport.groups[0].opts[0].fare)} · 방법 {transport.groups[0].opts.length}가지 비교</div>
            </div>
            <ChevronRight className="size-5 text-muted-foreground" />
          </CardContent>
        </Card>
      </button>

      <p className="px-1 text-center text-xs text-muted-foreground">
        고친 내용은 바로 저장되고 20초 안에 서로의 화면에 반영돼요.
      </p>
    </div>
  )
}
