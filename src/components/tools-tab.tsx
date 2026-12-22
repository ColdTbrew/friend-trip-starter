import * as React from 'react'
import { ChevronLeft, Languages, Pencil, Plus, Car, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { HOTEL_JA, AIRPORT_CARDS } from '@/lib/hotel'
import { uid } from '@/lib/trip'
import { useTrip } from '@/lib/store'
import type { PhraseItem } from '@/lib/types'
import { useTab } from './app-shell'
import { LearnView } from './learn-tab'
import { LEARN_PHRASES } from '@/lib/learn'
import { EditDrawer, Field } from './edit-drawer'

type OpenCard =
  | { kind: 'taxi' }
  | { kind: 'airport'; id: string }
  | { kind: 'phrase'; id: string }

export function ToolsTab() {
  const { s, update } = useTrip()
  const { go, view } = useTab()
  const phrases = s.phrases?.data.items ?? []
  const [open, setOpen] = React.useState<OpenCard | null>(view === 'taxi' ? { kind: 'taxi' } : null)
  const [edit, setEdit] = React.useState<PhraseItem | null>(null)
  const [isNew, setIsNew] = React.useState(false)

  React.useEffect(() => {
    if (view === 'taxi') setOpen({ kind: 'taxi' })
  }, [view])

  const current = (() => {
    if (!open) return -1
    if (open.kind === 'taxi') return 0
    if (open.kind === 'airport') return 1 + AIRPORT_CARDS.findIndex((c) => c.id === open.id)
    const i = phrases.findIndex((p) => p.id === open.id)
    return i >= 0 ? 1 + AIRPORT_CARDS.length + i : -1
  })()
  const total = 1 + AIRPORT_CARDS.length + phrases.length
  const goIdx = (i: number) => {
    if (i < 0 || i >= total) return
    if (i === 0) setOpen({ kind: 'taxi' })
    else if (i <= AIRPORT_CARDS.length) setOpen({ kind: 'airport', id: AIRPORT_CARDS[i - 1].id })
    else setOpen({ kind: 'phrase', id: phrases[i - 1 - AIRPORT_CARDS.length].id })
  }

  if (view === 'learn' || view === 'learn-flash' || view === 'learn-quiz') {
    return <LearnView />
  }

  return (
    <div className="grid gap-4">
      <button type="button" onClick={() => go('summary')} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" /> 요약으로
      </button>

      <section className="grid gap-2">
        <h2 className="px-1 text-[15px] font-bold">일본어 배우기</h2>
        <button type="button" onClick={() => go('tools', 'learn')} className="text-left">
          <Card className="transition active:scale-[0.99]">
            <CardContent className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400"><Languages className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">간단한 인삿말</div>
                <div className="text-xs text-muted-foreground">카드·듣기·퀴즈 · {LEARN_PHRASES.length}문장</div>
              </div>
            </CardContent>
          </Card>
        </button>
      </section>

      <section className="grid gap-2">
        <h2 className="px-1 text-[15px] font-bold">택시 · 공항 카드</h2>
        <button type="button" onClick={() => setOpen({ kind: 'taxi' })} className="text-left">
          <Card className="transition active:scale-[0.99]">
            <CardContent className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400"><Car className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">숙소 택시 카드</div>
                <div className="text-xs text-muted-foreground">{HOTEL_JA.name} · {HOTEL_JA.address}</div>
              </div>
            </CardContent>
          </Card>
        </button>
        {AIRPORT_CARDS.map((c) => (
          <button key={c.id} type="button" onClick={() => setOpen({ kind: 'airport', id: c.id })} className="text-left">
            <Card className="transition active:scale-[0.99]">
              <CardContent className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-700 dark:text-sky-400"><Languages className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{c.ko}</div>
                  <div className="text-xs text-muted-foreground">{c.ja}</div>
                </div>
              </CardContent>
            </Card>
          </button>
        ))}
      </section>

      <section className="grid gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[15px] font-bold">일본어 카드</h2>
          <Button size="sm" className="h-8 rounded-full" onClick={() => { setIsNew(true); setEdit({ id: uid(), ko: '', ja: '', reading: '' }) }}><Plus /> 추가</Button>
        </div>
        {phrases.map((p) => (
          <div key={p.id} className="flex items-stretch gap-1">
            <button type="button" onClick={() => setOpen({ kind: 'phrase', id: p.id })}
              className="min-w-0 flex-1 rounded-2xl border bg-card p-3.5 text-left shadow-xs transition active:scale-[0.99]">
              <div className="font-semibold">{p.ko}</div>
              <div className="mt-0.5 text-[15px]">{p.ja}</div>
              <div className="text-xs text-muted-foreground">{p.reading}</div>
            </button>
            <Button size="icon" variant="ghost" className="size-11 shrink-0 self-center rounded-full" aria-label="고치기"
              onClick={() => { setIsNew(false); setEdit({ ...p }) }}><Pencil className="size-4" /></Button>
          </div>
        ))}
      </section>

      <EditDrawer
        open={!!edit} onOpenChange={(o) => !o && setEdit(null)} section="phrases"
        title={isNew ? '문구 추가' : '문구 고치기'}
        onSave={() => {
          if (!edit) return
          if (!edit.ko.trim() || !edit.ja.trim()) { alert('한국어와 일본어를 넣어 주세요'); return false }
          const row = { ...edit, ko: edit.ko.trim(), ja: edit.ja.trim(), reading: edit.reading.trim() }
          update('phrases', (d) => {
            const i = d.items.findIndex((x) => x.id === row.id)
            if (i >= 0) d.items[i] = row
            else d.items.push(row)
          })
        }}
        onDelete={isNew ? undefined : () => edit && update('phrases', (d) => { d.items = d.items.filter((x) => x.id !== edit.id) })}
      >
        {edit && (
          <>
            <Field label="뜻 (한국어)"><Input className="h-12 text-base" value={edit.ko} onChange={(e) => setEdit({ ...edit, ko: e.target.value })} /></Field>
            <Field label="일본어"><Input className="h-12 text-base" value={edit.ja} onChange={(e) => setEdit({ ...edit, ja: e.target.value })} /></Field>
            <Field label="읽기 (히라가나·로마자)"><Input className="h-12 text-base" value={edit.reading} onChange={(e) => setEdit({ ...edit, reading: e.target.value })} /></Field>
          </>
        )}
      </EditDrawer>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-white">
          <div className="pt-safe flex items-center justify-between px-3 py-2">
            <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setOpen(null)}><X /> 닫기</Button>
            <div className="text-sm text-white/60 tabular-nums">{current + 1} / {total}</div>
            <div className="w-16" />
          </div>
          <div className="flex min-h-0 flex-1 items-center px-5 pb-8">
            {open.kind === 'taxi' && <CarFace />}
            {open.kind === 'airport' && <AirportFace id={open.id} />}
            {open.kind === 'phrase' && <PhraseFace item={phrases.find((p) => p.id === open.id)} />}
          </div>
          <div className="pb-safe grid grid-cols-2 gap-2 px-4 py-3">
            <Button variant="secondary" size="lg" className="h-12 rounded-full" disabled={current <= 0} onClick={() => goIdx(current - 1)}>이전</Button>
            <Button size="lg" className="h-12 rounded-full bg-white text-zinc-900 hover:bg-white/90" disabled={current >= total - 1} onClick={() => goIdx(current + 1)}>다음</Button>
          </div>
        </div>
      )}
    </div>
  )
}

function CarFace() {
  return (
    <div className="w-full text-center">
      <div className="text-sm font-medium tracking-wide text-white/60">택시 기사에게 보여 주세요</div>
      <div className="mt-6 text-[clamp(26px,7vw,44px)] leading-snug font-black">
        この住所まで<br />お願いします。
      </div>
      <div className="mt-8 text-[13px] text-white/60">이 주소로 가 주세요</div>
      <div className="mt-3 text-[clamp(22px,6vw,36px)] leading-snug font-extrabold">{HOTEL_JA.name}</div>
      <div className="mt-1 text-[clamp(18px,5vw,28px)] leading-snug font-bold">{HOTEL_JA.address}</div>
      <div className="mt-6 text-sm text-white/50">{HOTEL_JA.nameEn}</div>
    </div>
  )
}

function AirportFace({ id }: { id: string }) {
  const c = AIRPORT_CARDS.find((x) => x.id === id)
  if (!c) return null
  return (
    <div className="w-full text-center">
      <div className="text-sm font-medium text-white/60">{c.ko}</div>
      <div className="mt-6 text-[clamp(28px,8vw,48px)] leading-tight font-black">{c.ja}</div>
      <div className="mt-4 text-xl text-white/80">{c.reading}</div>
      <p className="mt-8 text-[15px] leading-relaxed text-white/70">{c.detail}</p>
    </div>
  )
}

function PhraseFace({ item }: { item?: PhraseItem }) {
  if (!item) return null
  return (
    <div className="w-full text-center">
      <div className="text-sm font-medium text-white/60">{item.ko}</div>
      <div className="mt-6 text-[clamp(32px,9vw,56px)] leading-tight font-black">{item.ja}</div>
      <div className="mt-5 text-2xl text-white/80">{item.reading}</div>
    </div>
  )
}
