import { trip } from '@/lib/trip-config'
import * as React from 'react'
import { Clock, MapPinned, Navigation } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DAYS } from '@/lib/types'
import { countdownLabel, destForItem, findNowNext, transitUrl, tripClock, usePreviewDay } from '@/lib/live'
import { useTrip } from '@/lib/store'
import { tmin } from '@/lib/trip'
import { cn } from '@/lib/utils'

function useTick() {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function TodayCard() {
  const { s } = useTrip()
  const { preview, setPreview } = usePreviewDay()
  const now = useTick()
  const clock = tripClock(preview, now)
  const { current, next } = findNowNext(s.schedule.data.items, clock.viewDate, clock.live.minutes)
  const focus = current || next
  const dest = focus ? destForItem(focus, s.places.data.items) : ''
  const maps = dest ? transitUrl(dest) : ''
  const target = focus ? (current ? (tmin(current.end) ?? tmin(current.start) ?? 0) : (tmin(next!.start) ?? 0)) : 0
  const count = focus && tmin(focus.start) != null ? countdownLabel(current ? target : tmin(next!.start)!, clock.live.minutes) : ''
  const day = DAYS.find((d) => d.date === clock.viewDate)

  if (!clock.liveInTrip && !clock.previewing) return null

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-zinc-900 to-zinc-700 py-0 text-white shadow-lg">
      <CardContent className="grid gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[13px] text-white/70">
            {clock.previewing ? `미리보기 · ${day?.label}(${day?.dow})` : `오늘 · ${day?.label}(${day?.dow}) · ${clock.live.time}`}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-white/70"><Clock className="size-3" /> {trip.city} 시간</span>
        </div>
        {focus ? (
          <>
            <div className="flex items-center gap-2">
              <Badge className="h-6 rounded-full bg-white/15 text-white hover:bg-white/20">
                {current ? '지금' : '다음'} · {count}
              </Badge>
              <span className="text-xs text-white/70" style={{ color: 'white' }}>{focus.start || '미정'}{focus.end ? `–${focus.end}` : ''}</span>
            </div>
            <div className="text-2xl leading-tight font-extrabold tracking-tight">{focus.title}</div>
            {focus.place ? <div className="flex items-start gap-1.5 text-sm text-white/85"><MapPinned className="mt-0.5 size-4 shrink-0" />{focus.place}</div> : null}
            {maps ? (
              <Button asChild className="mt-1 h-11 rounded-full bg-white text-zinc-900 hover:bg-white/90">
                <a href={maps} target="_blank" rel="noopener"><Navigation /> 대중교통으로 가기</a>
              </Button>
            ) : null}
          </>
        ) : (
          <div>
            <div className="text-xl font-bold">이 날의 남은 일정이 없어요</div>
            <p className="mt-1 text-sm text-white/75">일정 탭에서 시간을 넣어 두면, 여기서 다음 일정을 알려 줘요.</p>
          </div>
        )}
        {clock.previewing ? (
          <button type="button" className="justify-self-start text-xs text-white/70 underline" onClick={() => setPreview(null)}>미리보기 끄기</button>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function DdayAndPreview({ dday }: { dday: number | null }) {
  const { preview, setPreview } = usePreviewDay()
  const live = tripClock(preview)
  if (live.liveInTrip) return null
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {DAYS.map((d) => (
          <button key={d.date} type="button" onClick={() => setPreview(preview === d.date ? null : d.date)}
            className={cn('h-8 rounded-full px-3 text-[13px] font-semibold',
              preview === d.date ? 'bg-white text-rose-600' : 'bg-white/15 text-white')}>
            {d.label} 미리보기
          </button>
        ))}
      </div>
      <div className="text-[12px] text-white/75">
        {dday == null ? '' : dday > 0 ? `출발까지 D-${dday}. ` : dday === 0 ? '출발 당일이에요. ' : '여행이 지났어요. '}
        날짜를 누르면 그날의 지금·다음 일정을 미리 볼 수 있어요.
      </div>
    </div>
  )
}
