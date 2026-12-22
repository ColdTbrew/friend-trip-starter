import { BASE, FOREIGN, DAYS } from '@/lib/trip-config'
import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { useTrip } from '@/lib/store'
import { PEOPLE } from '@/lib/types'
import { formatBase, roundBase } from '@/lib/trip'
import { useFx } from '@/lib/live'
import { buildStats, PERSON_COLORS, roundParts, STAT_CATS, STAT_COLORS, type StatCat } from '@/lib/expense-stats'
import { cn } from '@/lib/utils'
import { CatBadge, ExpenseRow } from './expense-bits'

const pct = (n: number) => (n >= 10 ? n.toFixed(0) : n.toFixed(1)) + '%'
const num = (n: number) => roundBase(n).toLocaleString('ko-KR')
const tint = (color: string, p = 16) => 'color-mix(in oklab, ' + color + ' ' + p + '%, transparent)'

function catBear(c: { bear: Record<string, number> }) {
  const t = roundBase(c.bear[PEOPLE[0]] + c.bear[PEOPLE[1]])
  const a = Math.min(roundBase(c.bear[PEOPLE[0]]), t)
  return { [PEOPLE[0]]: a, [PEOPLE[1]]: t - a }
}

function Donut({ slices, perPerson }: { slices: { cat: StatCat; share: number }[]; perPerson: number }) {
  const R = 58, SW = 28, C = 2 * Math.PI * R
  let acc = 0
  return (
    <div className="relative mx-auto size-[184px] shrink-0">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label="영역별 비율 도넛 차트">
        <circle cx="80" cy="80" r={R} fill="none" stroke="var(--muted)" strokeWidth={SW} />
        {slices.map((s) => {
          const len = (s.share / 100) * C
          const vis = Math.max(len - 2, 0)
          const el = <circle key={s.cat} cx="80" cy="80" r={R} fill="none" stroke={STAT_COLORS[s.cat]} strokeWidth={SW}
            strokeDasharray={vis + ' ' + (C - vis)} strokeDashoffset={-(acc + 1)} />
          acc += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="text-[11px] font-medium text-muted-foreground">1인당</div>
        <div className="text-[19px] leading-tight font-extrabold tabular-nums">{num(perPerson)}</div>
        <div className="text-[11px] text-muted-foreground">{BASE}</div>
      </div>
    </div>
  )
}

export function ExpenseStats() {
  const { s } = useTrip()
  const ex = s.expenses.data
  const { data: fx } = useFx()
  const live = fx?.per100 ?? null
  const st = React.useMemo(() => buildStats(ex, live), [ex, live])
  const [open, setOpen] = React.useState<StatCat | null>(null)

  const shownTotal = roundBase(st.total)
  const ppTotal = roundBase(shownTotal / PEOPLE.length)
  const catShown = roundParts(st.cats.map((c) => c.total), st.total)
  const dayShown = roundParts(st.days.map((d) => d.total), st.total)
  const catPP = roundParts(catShown.map((v) => v / PEOPLE.length), ppTotal)
  const dayPP = roundParts(dayShown.map((v) => v / PEOPLE.length), ppTotal)
  const bearS = Math.min(roundBase(st.bear[PEOPLE[0]]), shownTotal)
  const bearShown: Record<string, number> = { [PEOPLE[0]]: bearS, [PEOPLE[1]]: shownTotal - bearS }
  const rateText = st.rates.length === 0 ? '외화 항목 없음'
    : st.rates.length === 1 && !st.anyItemRate ? '100 ' + FOREIGN + ' = ' + st.rates[0].toLocaleString('ko-KR') + ' ' + BASE + (ex.rate ? ' (직접 지정)' : ' (실시간)')
    : '항목별 환율 적용 (' + st.rates.map((r) => r.toLocaleString('ko-KR')).join(', ') + ' ' + BASE + '/100 ' + FOREIGN + ')'

  const pre = st.days.findIndex((d) => d.day === '여행 전')
  const tripDays = st.days.map((d, i) => ({ ...d, i })).filter((d) => d.day !== '여행 전')
  const dayBars = tripDays.map((d) => {
    const segs = STAT_CATS.map((cat) => ({
      cat,
      v: st.rows.filter((r) => r.day === d.day && r.cat === cat).reduce((a, r) => a + (r.converted ?? 0), 0) / PEOPLE.length,
    })).filter((x) => x.v > 0)
    return { ...d, segs, pp: dayPP[d.i], all: dayShown[d.i] }
  })
  const maxBar = Math.max(1, ...dayBars.map((d) => d.pp))
  const BAR_H = 116

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4" data-testid="expense-stats">
      {/* 1인당 히어로 */}
      <section className="min-w-0 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-5 shadow-sm">
        <div className="text-sm font-semibold text-muted-foreground">1인당 평균 경비</div>
        <div className="mt-1 text-[42px] leading-none font-extrabold tracking-tight tabular-nums" data-testid="stats-perperson">{formatBase(ppTotal)}</div>
        <div className="mt-2 text-[13px] text-muted-foreground tabular-nums" data-testid="stats-total">전체 {formatBase(shownTotal)} · {st.count}건</div>
        {st.missing ? <div className="mt-1 text-xs text-destructive">환율 없는 외화 항목 {st.missing}개 제외</div> : null}

        <div className="mt-5"><Donut slices={st.cats} perPerson={ppTotal} /></div>
        <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3">
          {st.cats.map((c, ci) => (
            <li key={c.cat} className="flex min-w-0 items-center gap-2">
              <span className="size-3 shrink-0 rounded-full" style={{ background: STAT_COLORS[c.cat] }} />
              <span className="min-w-0">
                <span className="block truncate text-xs text-muted-foreground">{c.cat} · {pct(c.share)}</span>
                <span className="block text-[15px] leading-tight font-bold tabular-nums">{formatBase(catPP[ci])}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 사람별 부담 */}
      <section className="min-w-0 rounded-3xl border bg-card p-4 shadow-sm">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-bold">사람별 부담</h2>
          <span className="text-[11px] text-muted-foreground">반반은 절반씩, 각자는 그 사람 몫</span>
        </div>
        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-muted">
          <div style={{ width: (st.total ? (st.bear[PEOPLE[0]] / st.total) * 100 : 50) + '%', background: PERSON_COLORS[PEOPLE[0]] }} />
          <div className="flex-1" style={{ background: PERSON_COLORS[PEOPLE[1]] }} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {PEOPLE.map((p) => (
            <div key={p} className="min-w-0 rounded-2xl bg-muted/70 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full" style={{ background: PERSON_COLORS[p] }} />{p} 부담</div>
              <div className="mt-0.5 text-[17px] font-extrabold tabular-nums" data-testid={'stats-bear-' + p}>{formatBase(bearShown[p] || 0)}</div>
              <div className="text-[11px] text-muted-foreground tabular-nums">{st.total ? pct(((st.bear[p] || 0) / st.total) * 100) : '-'} · 직접 낸 돈 {formatBase(st.paid[p] || 0)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 영역별 순위 */}
      <div className="px-1">
        <h2 className="text-lg font-extrabold">사용 영역별</h2>
        <p className="text-xs text-muted-foreground">금액은 1인당이에요. 누르면 항목이 펼쳐져요.</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
        {st.cats.map((c, ci) => {
          const on = open === c.cat
          const color = STAT_COLORS[c.cat]
          const b = catBear(c)
          return (
            <div key={c.cat} className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm" data-cat={c.cat}>
              <button type="button" onClick={() => setOpen(on ? null : c.cat)} aria-expanded={on} className="grid w-full min-w-0 gap-2.5 p-3.5 text-left">
                <div className="flex min-w-0 items-center gap-3">
                  <CatBadge cat={c.cat} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-bold">{c.cat}</div>
                    <div className="text-xs text-muted-foreground tabular-nums">{pct(c.share)} · {c.count}건</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[19px] leading-tight font-extrabold tabular-nums" data-testid="cat-perperson">{formatBase(catPP[ci])}</div>
                    <div className="text-[10px] text-muted-foreground">1인당</div>
                  </div>
                  <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition', on && 'rotate-180')} />
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: tint(color, 15) }}>
                  <div className="h-full rounded-full" style={{ width: Math.max(c.share, 1.5) + '%', background: color }} />
                </div>
              </button>
              {on && (
                <div className="border-t bg-muted/30">
                  <div className="grid grid-cols-3 gap-2 px-3.5 py-3 text-center tabular-nums">
                    {[...PEOPLE.map(k => ({ k, v: b[k], c: PERSON_COLORS[k] })), { k: '전체', v: catShown[ci], c: '' }].map((x) => (
                      <div key={x.k} className="min-w-0 rounded-xl bg-card px-1.5 py-2 ring-1 ring-border">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">{x.c ? <span className="size-1.5 rounded-full" style={{ background: x.c }} /> : null}{x.k}</div>
                        <div className="text-[13px] font-bold" data-testid={x.k === '전체' ? 'cat-total' : undefined}>{formatBase(x.v)}</div>
                      </div>
                    ))}
                  </div>
                  <ul className="divide-y border-t bg-card">
                    {c.items.map((r) => <li key={r.e.id}><ExpenseRow r={r} showDay /></li>)}
                  </ul>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 날짜별 */}
      <div className="px-1">
        <h2 className="text-lg font-extrabold">날짜별</h2>
        <p className="text-xs text-muted-foreground">1인당 금액이에요. 막대 색은 위 영역 색과 같아요.</p>
      </div>
      {pre >= 0 && (
        <section className="min-w-0 rounded-2xl border bg-card p-3.5 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex shrink-0 -space-x-2">
              <CatBadge cat="항공" size={34} /><CatBadge cat="숙소" size={34} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-bold">여행 전 예약</div>
              <div className="text-xs text-muted-foreground">{st.days[pre].count}건</div>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <div className="text-[17px] font-extrabold" data-testid="day-perperson">{formatBase(dayPP[pre])}</div>
              <div className="text-[10px] text-muted-foreground" data-testid="day-total">전체 {formatBase(dayShown[pre])}</div>
            </div>
          </div>
        </section>
      )}
      <section className="min-w-0 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold">여행 중 하루하루</h3>
          <span className="text-xs text-muted-foreground tabular-nums">{dayBars.length}일 1인당 {formatBase(dayBars.reduce((a, d) => a + d.pp, 0))}</span>
        </div>
        <div className="grid items-end gap-2" style={{ gridTemplateColumns: 'repeat(' + Math.min(4, Math.max(dayBars.length, 1)) + ', minmax(0, 1fr))' }}>
          {dayBars.map((d) => (
            <div key={d.day} className="flex min-w-0 flex-col items-center justify-end gap-1">
              <div className="text-[13px] font-extrabold tabular-nums" data-testid="day-perperson">{num(d.pp)}</div>
              <div className="flex w-full max-w-[56px] flex-col-reverse overflow-hidden rounded-xl" style={{ height: Math.max((d.pp / maxBar) * BAR_H, 6) }}>
                {d.segs.map((sg) => <div key={sg.cat} style={{ flexGrow: sg.v, background: STAT_COLORS[sg.cat], minHeight: 2 }} title={sg.cat} />)}
              </div>
              <div className="text-[13px] font-bold">{d.day}</div>
              <div className="text-[10px] text-muted-foreground tabular-nums">{DAYS.find(day => day.label === d.day)?.dow} {d.count}건</div>
              <div className="text-[10px] tracking-tight text-muted-foreground tabular-nums" data-testid="day-total">전체 {num(d.all)}</div>
            </div>
          ))}
        </div>
      </section>

      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">환율 {rateText} · 날짜는 항목 이름 앞 날짜(예: {DAYS[0].label}) 기준이고, 날짜가 없으면 여행 전 예약으로 봐요.</p>
    </div>
  )
}
