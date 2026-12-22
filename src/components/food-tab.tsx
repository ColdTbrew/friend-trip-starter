import { useVoter } from '@/lib/use-voter'
import { formatForeign } from '@/lib/trip'
import * as React from 'react'
import { ChevronLeft, ExternalLink, Plus, RotateCcw, ThumbsUp, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useTab } from './app-shell'
import { AddFoodDrawer } from './add-food-drawer'
import { allCards, applyFilter, bucket, DAY_LABEL, FOOD_FILTERS, priceLabel, setVote, votesOf, vibe, type FoodCard, type FoodFilter } from '@/lib/food'
import { useTrip } from '@/lib/store'
import { PEOPLE, type FoodVote, type Person } from '@/lib/types'
import { cn } from '@/lib/utils'

const THRESHOLD = 88

const FilterCtx = React.createContext<{ filter: FoodFilter; setFilter: (f: FoodFilter) => void }>({
  filter: 'all', setFilter: () => {},
})

export function FoodTab() {
  const { view } = useTab()
  const [filter, setFilter] = React.useState<FoodFilter>('all')
  return (
    <FilterCtx.Provider value={{ filter, setFilter }}>
      {view === 'results' ? <ResultsView /> : <SwipeView />}
    </FilterCtx.Provider>
  )
}

function FilterChips() {
  const { filter, setFilter } = React.useContext(FilterCtx)
  return (
    <div className="flex gap-1.5 px-0.5">
      {FOOD_FILTERS.map((f) => (
        <Button key={f.id} size="sm" variant={filter === f.id ? 'default' : 'outline'}
          className="h-8 rounded-full px-3" onClick={() => setFilter(f.id)}>{f.label}</Button>
      ))}
    </div>
  )
}

function VoterBar({ voter, pick }: { voter: Person | null; pick: (p: Person) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-muted-foreground">나는</span>
      {PEOPLE.map((p) => (
        <Button key={p} size="sm" variant={voter === p ? 'default' : 'outline'} className="h-8 rounded-full px-3"
          onClick={() => pick(p)}>{p}</Button>
      ))}
    </div>
  )
}

function SwipeView() {
  const { s, update } = useTrip()
  const { go } = useTab()
  const { voter, pick } = useVoter()
  const { filter } = React.useContext(FilterCtx)
  const [add, setAdd] = React.useState(false)
  const cards = applyFilter(allCards(s.restaurants.data), filter)
  const remaining = voter ? cards.filter((c) => !votesOf(s.restaurants.data, c.id)[voter]) : cards
  const current = remaining[0]
  const next = remaining[1]
  const [gone, setGone] = React.useState<'yes' | 'no' | null>(null)
  const undo = React.useRef<{ id: string; prev?: FoodVote }[]>([])
  const [toast, setToast] = React.useState('')

  const commit = (id: string, vote: FoodVote) => {
    if (!voter) return
    const prev = votesOf(s.restaurants.data, id)[voter]
    undo.current.push({ id, prev })
    update('restaurants', (d) => setVote(d, id, voter, vote))
    setToast(vote === 'yes' ? '수락했어요' : '제외했어요')
  }

  const vote = (v: FoodVote) => {
    if (!current || !voter) return
    setGone(v)
    window.setTimeout(() => {
      commit(current.id, v)
      setGone(null)
    }, 240)
  }

  const onUndo = () => {
    const last = undo.current.pop()
    if (!last || !voter) return
    update('restaurants', (d) => setVote(d, last.id, voter, last.prev))
    setGone(null)
    setToast('바로 전 선택을 취소했어요')
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <VoterBar voter={voter} pick={pick} />
        <div className="flex items-center">
          <Button size="sm" variant="ghost" className="h-8 rounded-full" onClick={() => setAdd(true)}><Plus /> 추가</Button>
          <Button size="sm" variant="ghost" className="h-8 rounded-full" onClick={() => go('food', 'results')}>결과 보기</Button>
        </div>
      </div>
      <FilterChips />

      {!voter ? (
        <Card className="overflow-hidden py-0">
          <CardContent className="grid gap-3 p-5">
            <div className="text-lg font-bold">먼저 누구인지 골라 주세요</div>
            <p className="text-sm text-muted-foreground">각자 폰에서 자기 이름을 고르고 카드를 넘기면, 서로 고른 결과가 같은 페이지에 모여요. 선택은 이 폰에만 기억돼요.</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {PEOPLE.map((p) => (
                <Button key={p} size="lg" className="h-14 rounded-2xl text-base" onClick={() => pick(p)}>{p}</Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : remaining.length === 0 ? (
        <Card className="overflow-hidden py-0">
          <CardContent className="grid gap-3 p-5 text-center">
            <div className="text-4xl">🔥</div>
            <div className="text-lg font-bold">이 분류의 카드를 다 봤어요</div>
            <p className="text-sm text-muted-foreground">수락·제외한 목록에서 두 사람 선택을 비교해 보세요. 고친 것도 바로 반영돼요.</p>
            <Button size="lg" className="h-12 rounded-full" onClick={() => go('food', 'results')}>결과 보기</Button>
            {undo.current.length > 0 && <Button variant="ghost" onClick={onUndo}><RotateCcw /> 마지막 선택 취소</Button>}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-end justify-between px-1">
            <div>
              <div className="text-[15px] font-bold">이 집 갈까요?</div>
              <div className="text-[13px] text-muted-foreground">{voter}님 · 남은 카드 {remaining.length}곳 / 전체 {cards.length}곳</div>
            </div>
          </div>
          <div className="relative mx-auto h-[calc(100dvh-20.5rem-env(safe-area-inset-bottom))] min-h-[360px] w-full max-w-[380px]">
            {next && <div className="absolute inset-0 translate-y-3 scale-[0.96]"><FoodCardView r={next} inert /></div>}
            <Swipeable key={current.id} disabled={!!gone} onYes={() => vote('yes')} onNo={() => vote('no')} fly={gone}>
              <FoodCardView r={current} />
            </Swipeable>
          </div>
          <div className="mx-auto flex items-center justify-center gap-4">
            <Button size="icon" variant="outline" className="size-14 rounded-full border-2 border-stone-300 text-stone-600 dark:border-stone-600"
              aria-label="제외" disabled={!!gone} onClick={() => vote('no')}><X className="size-7" /></Button>
            <Button size="icon" variant="secondary" className="size-12 rounded-full" aria-label="되돌리기"
              disabled={!undo.current.length} onClick={onUndo}><RotateCcw className="size-5" /></Button>
            <Button size="icon" className="size-14 rounded-full bg-amber-500 text-white hover:bg-amber-600"
              aria-label="수락" disabled={!!gone} onClick={() => vote('yes')}><ThumbsUp className="size-7" /></Button>
          </div>
          {toast ? <p className="text-center text-[13px] text-muted-foreground">{toast}</p> : null}
        </>
      )}
      <AddFoodDrawer open={add} onOpenChange={setAdd} />
    </div>
  )
}

function Swipeable({ children, onYes, onNo, disabled, fly }: {
  children: React.ReactNode; onYes: () => void; onNo: () => void; disabled?: boolean; fly?: 'yes' | 'no' | null
}) {
  const [pos, setPos] = React.useState({ x: 0, y: 0 })
  const drag = React.useRef<{ x: number; y: number; px: number; py: number; down: boolean } | null>(null)
  const live = fly ? { x: fly === 'yes' ? 420 : -420, y: 24 } : pos
  const rot = live.x / 18
  const yes = Math.min(1, Math.max(0, live.x / THRESHOLD))
  const no = Math.min(1, Math.max(0, -live.x / THRESHOLD))

  const end = (x: number) => {
    if (x > THRESHOLD) onYes()
    else if (x < -THRESHOLD) onNo()
    else setPos({ x: 0, y: 0 })
    drag.current = null
  }
  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled || (e.target as HTMLElement).closest('a,button')) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { x: 0, y: 0, px: e.clientX, py: e.clientY, down: true }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d?.down) return
    d.x = e.clientX - d.px
    d.y = e.clientY - d.py
    setPos({ x: d.x, y: d.y })
  }
  const onPointerUp = () => {
    const d = drag.current
    if (!d?.down) return
    end(d.x)
  }

  return (
    <div
      className={cn('absolute inset-0 touch-none select-none', disabled ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing')}
      style={{ transform: `translate(${live.x}px, ${live.y}px) rotate(${rot}deg)`, transition: drag.current?.down ? 'none' : 'transform 240ms ease' }}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
    >
      <div className="absolute inset-x-5 top-5 z-10 flex justify-between text-lg font-extrabold tracking-wide">
        <span className="rounded-xl border-2 border-amber-500 bg-white/90 px-3 py-1 text-amber-700 dark:bg-black/60 dark:text-amber-400" style={{ opacity: yes }}>수락</span>
        <span className="rounded-xl border-2 border-stone-500 bg-white/90 px-3 py-1 text-stone-600 dark:bg-black/60" style={{ opacity: no }}>제외</span>
      </div>
      {children}
    </div>
  )
}

function FoodCardView({ r, inert }: { r: FoodCard; inert?: boolean }) {
  const v = vibe(r.category)
  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-[28px] border bg-card shadow-xl', inert && 'pointer-events-none opacity-80')}>
      <div className={cn('relative shrink-0 bg-gradient-to-br px-5 pt-5 pb-4 text-white', v.from, v.to)}>
        <div className="pointer-events-none absolute -right-4 -bottom-8 text-[88px] leading-none opacity-20 select-none">{r.categoryEmoji}</div>
        <div className="flex flex-wrap gap-1.5">
          <Badge className="h-6 rounded-full bg-white/20 text-white hover:bg-white/20">{r.categoryEmoji} {r.category}</Badge>
          {r.area ? <Badge className="h-6 rounded-full bg-white/20 text-white hover:bg-white/20">{r.area}</Badge> : null}
          {r.custom ? <Badge className="h-6 rounded-full bg-white text-rose-600 hover:bg-white">직접 추가</Badge> : null}
        </div>
        <h2 className="mt-2 text-[22px] leading-tight font-extrabold tracking-tight">{r.nameKo}</h2>
        {r.nameJa ? <div className="mt-0.5 text-[13px] text-white/85">{r.nameJa}</div> : null}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.googleRating != null && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold text-rose-600">Google {r.googleRating.toFixed(1)}{r.googleReviewCount ? ` · ${r.googleReviewCount.toLocaleString('ko-KR')}개` : ''}</span>
          )}
          {r.tabelogScore != null && (
            <span className="rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-bold text-white">Tabelog {r.tabelogScore.toFixed(2)}</span>
          )}
          {priceLabel(r) && <span className="rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white">1인 {priceLabel(r)}</span>}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {r.menus.length > 0 && (
          <div>
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">대표 메뉴</div>
            <ul className="mt-1.5 grid gap-1">
              {r.menus.map((m) => (
                <li key={m.name} className="flex items-baseline justify-between gap-2 text-[14px]">
                  <span>{m.name}</span>
                  {m.price != null ? <span className="shrink-0 font-semibold tabular-nums">{formatForeign(m.price)}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.reviewSummary ? <p className="text-[14px] leading-relaxed text-foreground/90">{r.reviewSummary}</p> : null}
        <div className="grid gap-1.5 text-[13px] text-muted-foreground">
          {r.hours ? <p><span className="font-medium text-foreground/80">영업 </span>{r.hours}</p> : null}
          {r.closed ? <p><span className="font-medium text-foreground/80">휴무 </span>{r.closed}</p> : null}
          {r.payment ? <p><span className="font-medium text-foreground/80">결제 </span>{r.payment}</p> : null}
          {r.reservation ? <p><span className="font-medium text-foreground/80">예약 </span>{r.reservation}</p> : null}
          {r.distanceFromHotel ? <p><span className="font-medium text-foreground/80">숙소에서 </span>{r.distanceFromHotel}</p> : null}
          {r.bestDayNote ? <p><span className="font-medium text-foreground/80">언제 </span>{r.bestDays.map((d) => DAY_LABEL[d] || d).join(', ')}{r.bestDays.length ? ' · ' : ''}{r.bestDayNote}</p> : null}
        </div>
      </div>
      {r.googleMapsUrl ? (
        <div className="shrink-0 border-t px-4 py-3">
          <Button asChild className="h-11 w-full rounded-full" variant="secondary">
            <a href={r.googleMapsUrl} target="_blank" rel="noopener" onPointerDown={(e) => e.stopPropagation()}>
              구글 지도에서 보기 <ExternalLink />
            </a>
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function ResultsView() {
  const { s, update } = useTrip()
  const { go } = useTab()
  const { voter, pick } = useVoter()
  const { filter } = React.useContext(FilterCtx)
  const cards = applyFilter(allCards(s.restaurants.data), filter)
  const groups = {
    match: cards.filter((c) => bucket(votesOf(s.restaurants.data, c.id)) === 'match'),
    one: cards.filter((c) => bucket(votesOf(s.restaurants.data, c.id)) === 'one'),
    no: cards.filter((c) => bucket(votesOf(s.restaurants.data, c.id)) === 'no'),
    pending: cards.filter((c) => bucket(votesOf(s.restaurants.data, c.id)) === 'pending'),
  }
  const [add, setAdd] = React.useState(false)

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" className="-ml-2 h-9 rounded-full" onClick={() => go('food')}><ChevronLeft /> 카드</Button>
        <div className="min-w-0 flex-1"><VoterBar voter={voter} pick={pick} /></div>
      </div>
      <FilterChips />
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['둘 다 콜', groups.match.length, '🔥'],
          ['한 명만', groups.one.length, '👍'],
          ['제외', groups.no.length, '–'],
        ].map(([l, n, i]) => (
          <div key={String(l)} className="rounded-2xl border bg-card px-2 py-3">
            <div className="text-lg">{i}</div>
            <div className="text-xl font-extrabold tabular-nums">{n}</div>
            <div className="text-[11px] text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <ResultGroup title="둘 다 콜 · 확정 후보" emoji="🔥" items={groups.match} empty="아직 둘이 같이 고른 집이 없어요. 카드를 더 넘겨 보세요." />
      <ResultGroup title="한 명만 수락" items={groups.one} empty="한 사람만 수락한 집은 아직 없어요." />
      <ResultGroup title="제외" items={groups.no} empty="제외한 집이 없어요." muted />
      {groups.pending.length > 0 && <ResultGroup title="아직 안 고른 집" items={groups.pending} empty="" />}
      <Button variant="outline" className="h-12 rounded-full" onClick={() => setAdd(true)}><Plus /> 후보 추가</Button>
      <p className="text-xs text-muted-foreground">기본 후보와 가격은 예시예요. 직접 추가한 가게는 방문 전 영업시간을 확인하세요.</p>

      <AddFoodDrawer open={add} onOpenChange={setAdd} />
    </div>
  )
}

function ResultGroup({ title, emoji, items, empty, muted }: { title: string; emoji?: string; items: FoodCard[]; empty: string; muted?: boolean }) {
  const { s, update } = useTrip()
  if (!items.length && !empty) return null
  return (
    <section className="grid gap-2">
      <h2 className="px-1 text-[15px] font-bold">{emoji ? `${emoji} ` : ''}{title} <span className="font-medium text-muted-foreground">{items.length}</span></h2>
      {!items.length ? <p className="px-1 text-sm text-muted-foreground">{empty}</p> : items.map((r) => {
        const v = votesOf(s.restaurants.data, r.id)
        return (
          <div key={r.id} className={cn('rounded-2xl border bg-card p-3.5 shadow-xs', muted && 'opacity-80')}>
            <div className="flex items-start gap-3">
              <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl text-white', vibe(r.category).from, vibe(r.category).to)}>{r.categoryEmoji}</div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold leading-snug">{r.nameKo}</div>
                <div className="text-[12px] text-muted-foreground">{[r.area, r.category].filter(Boolean).join(' · ')}</div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                  {r.googleRating != null && <span className="rounded-full bg-muted px-2 py-0.5 font-medium">G {r.googleRating.toFixed(1)}</span>}
                  {r.tabelogScore != null && <span className="rounded-full bg-muted px-2 py-0.5 font-medium">T {r.tabelogScore.toFixed(2)}</span>}
                  {priceLabel(r) && <span className="rounded-full bg-muted px-2 py-0.5">{priceLabel(r)}</span>}
                </div>
              </div>
              {r.googleMapsUrl ? (
                <Button asChild size="icon" variant="secondary" className="size-10 rounded-full">
                  <a href={r.googleMapsUrl} target="_blank" rel="noopener" aria-label="구글 지도"><ExternalLink className="size-4" /></a>
                </Button>
              ) : null}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PEOPLE.map((p) => (
                <VotePills key={p} person={p} value={v[p]} onChange={(nv) => update('restaurants', (d) => setVote(d, r.id, p, nv))} />
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}

function VotePills({ person, value, onChange }: { person: Person; value?: FoodVote; onChange: (v: FoodVote | undefined) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-muted/60 p-1">
      <span className="w-10 pl-1.5 text-[11px] font-medium text-muted-foreground">{person}</span>
      <button type="button" onClick={() => onChange(value === 'yes' ? undefined : 'yes')}
        className={cn('inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full text-[12px] font-semibold',
          value === 'yes' ? 'bg-amber-500 text-white' : 'text-muted-foreground')} aria-pressed={value === 'yes'}>
        <ThumbsUp className="size-3.5" /> 수락
      </button>
      <button type="button" onClick={() => onChange(value === 'no' ? undefined : 'no')}
        className={cn('inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full text-[12px] font-semibold',
          value === 'no' ? 'bg-stone-700 text-white' : 'text-muted-foreground')} aria-pressed={value === 'no'}>
        <X className="size-3.5" /> 제외
      </button>
    </div>
  )
}

