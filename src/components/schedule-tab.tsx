import * as React from 'react'
import { Clock, MapPin, Plus } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { useTrip } from '@/lib/store'
import { CATS, DAYS, type ScheduleItem } from '@/lib/types'
import { colorOf, sortSchedule, tmin, uid } from '@/lib/trip'
import { cn } from '@/lib/utils'
import { EditDrawer, Field } from './edit-drawer'
import { WeekGrid } from './week-grid'
import { AccessView } from './access-view'
import { useTab } from './app-shell'
import { DayWeather, useWeatherMap } from './weather-bits'
import { CalDownload } from './cal-download'
import { TicketPhotos } from './ticket-photos'
import { deleteTicketsForScheduleClient } from '@/lib/ticket-store'

const dayLabel = (d: string) => {
  const x = DAYS.find((y) => y.date === d)
  return x ? `${x.label} (${x.dow})` : d
}

export function ScheduleTab() {
  const { s, update } = useTrip()
  const { view, go } = useTab()
  const v = view === 'week' || view === 'access' ? view : 'list'
  const [edit, setEdit] = React.useState<ScheduleItem | null>(null)
  const [isNew, setIsNew] = React.useState(false)
  const items = sortSchedule(s.schedule.data.items)
  const weather = useWeatherMap()

  const openNew = (date: string = DAYS[0].date) => {
    setIsNew(true)
    setEdit({ id: uid(), date, start: '', end: '', title: '', cat: '관광·식사', place: '', memo: '' })
  }
  const openEdit = (it: ScheduleItem) => { setIsNew(false); setEdit({ ...it }) }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <CalDownload className="h-9" />
      </div>
      <Tabs value={v} onValueChange={(x) => go('schedule', x === 'list' ? undefined : x)}>
        <TabsList className="sticky top-[calc(3.5rem+env(safe-area-inset-top)+0.5rem)] z-20 mb-3 grid h-11 w-full grid-cols-3 shadow-sm">
          <TabsTrigger value="list" className="text-[15px]">목록</TabsTrigger>
          <TabsTrigger value="week" className="text-[15px]">주간표</TabsTrigger>
          <TabsTrigger value="access" className="text-[15px]">공항↔숙소</TabsTrigger>
        </TabsList>
        <TabsContent value="list">
          <div className="grid gap-5">
            {DAYS.map((d) => {
              const its = items.filter((i) => i.date === d.date)
              return (
                <section key={d.date}>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <div>
                      <h2 className="text-[15px] font-bold">{d.label} <span className="text-muted-foreground">({d.dow})</span></h2>
                      <DayWeather day={weather.map[d.date]} className="mt-0.5" />
                    </div>
                    <Button variant="ghost" size="sm" className="h-8 text-muted-foreground" onClick={() => openNew(d.date)}><Plus /> 추가</Button>
                  </div>
                  <ol className="relative grid gap-2 pl-4 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border">
                    {its.length === 0 && <li className="py-3 text-sm text-muted-foreground">아직 일정이 없어요</li>}
                    {its.map((it) => (
                      <li key={it.id} className="relative">
                        <span className="absolute top-5 -left-[15px] size-[11px] rounded-full ring-4 ring-background" style={{ background: colorOf(it.cat) }} />
                        <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
                          <button onClick={() => openEdit(it)}
                            className="flex w-full gap-3 p-3.5 text-left transition active:bg-muted/60">
                            <div className="w-12 shrink-0 tabular-nums">
                              <div className={cn('text-[15px] font-bold', !it.start && 'text-muted-foreground')}>{it.start || '미정'}</div>
                              {it.end ? <div className="text-xs text-muted-foreground">~{it.end}</div> : null}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start gap-2">
                                <span className="flex-1 font-semibold leading-snug">{it.title}</span>
                                <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: `color-mix(in oklch, ${colorOf(it.cat)} 15%, transparent)`, color: colorOf(it.cat) }}>{it.cat}</span>
                              </div>
                              {it.place ? <div className="mt-1 flex items-start gap-1 text-[13px] text-muted-foreground"><MapPin className="mt-0.5 size-3.5 shrink-0" />{it.place}</div> : null}
                              {it.memo ? <div className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{it.memo}</div> : null}
                            </div>
                          </button>
                          <TicketPhotos scheduleId={it.id} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )
            })}
          </div>
        </TabsContent>
        <TabsContent value="week">
          <WeekGrid items={items} onOpen={openEdit} />
        </TabsContent>
        <TabsContent value="access">
          <AccessView />
        </TabsContent>
      </Tabs>

      {v !== 'access' && (
        <Button onClick={() => openNew()} size="lg" aria-label="일정 추가"
          className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 h-14 rounded-full px-5 text-base shadow-lg shadow-primary/30">
          <Plus className="size-5" /> 일정
        </Button>
      )}

      <EditDrawer
        open={!!edit}
        onOpenChange={(o) => !o && setEdit(null)}
        section="schedule"
        title={isNew ? '일정 추가' : '일정 고치기'}
        description="시간을 비우면 주간표의 '미정' 칸에 들어가요."
        onSave={() => {
          if (!edit) return
          if (!edit.title.trim()) { alert('제목을 넣어 주세요'); return false }
          const it = { ...edit, title: edit.title.trim() }
          update('schedule', (d) => {
            const i = d.items.findIndex((x) => x.id === it.id)
            if (i >= 0) d.items[i] = it
            else d.items.push(it)
          })
        }}
        onDelete={isNew ? undefined : () => edit && (update('schedule', (d) => { d.items = d.items.filter((x) => x.id !== edit.id) }), void deleteTicketsForScheduleClient(edit.id))}
      >
        {edit && (
          <>
            <Field label="날짜">
              <div className="grid grid-cols-4 gap-1.5">
                {DAYS.map((d) => (
                  <button key={d.date} onClick={() => setEdit({ ...edit, date: d.date })}
                    className={cn('rounded-xl border py-2 text-sm font-semibold transition', edit.date === d.date ? 'border-primary bg-primary text-primary-foreground' : 'bg-card')}>
                    {d.label}<div className="text-[11px] font-normal opacity-80">{d.dow}</div>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="제목"><Input className="h-12 text-base" value={edit.title} placeholder="예: 구로몬 시장 점심" onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="시작"><TimeInput value={edit.start} onChange={(start) => setEdit({ ...edit, start })} /></Field>
              <Field label="끝"><TimeInput value={edit.end} onChange={(end) => setEdit({ ...edit, end })} /></Field>
            </div>
            {(edit.start || edit.end) && (
              <button className="-mt-2 justify-self-start text-[13px] font-medium text-primary" onClick={() => setEdit({ ...edit, start: '', end: '' })}>시간 비우기 (미정으로)</button>
            )}
            <Field label="분류">
              <div className="flex flex-wrap gap-1.5">
                {CATS.map((c) => (
                  <button key={c} onClick={() => setEdit({ ...edit, cat: c })}
                    className={cn('flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition', edit.cat === c ? 'text-white' : 'bg-card')}
                    style={edit.cat === c ? { background: colorOf(c), borderColor: colorOf(c) } : undefined}>
                    <span className="size-2 rounded-full" style={{ background: edit.cat === c ? '#fff' : colorOf(c) }} />{c}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="장소"><Input className="h-12 text-base" value={edit.place} onChange={(e) => setEdit({ ...edit, place: e.target.value })} /></Field>
            <Field label="메모"><Textarea className="min-h-20 text-base" value={edit.memo} onChange={(e) => setEdit({ ...edit, memo: e.target.value })} /></Field>
            {!isNew ? <TicketPhotos scheduleId={edit.id} compact /> : null}
          </>
        )}
      </EditDrawer>
    </div>
  )
}

function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <Clock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="time" className="h-12 pl-9 text-base tabular-nums" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export { tmin, dayLabel }
