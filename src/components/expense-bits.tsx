import { FOREIGN } from '@/lib/trip-config'
import * as React from 'react'
import { formatBase, formatForeign } from '@/lib/trip'
import { describeExpense, PERSON_COLORS, STAT_COLORS, STAT_EMOJI, type StatCat, type StatRow } from '@/lib/expense-stats'
import { cn } from '@/lib/utils'

const tint = (color: string, pct = 16) => 'color-mix(in oklab, ' + color + ' ' + pct + '%, transparent)'

export function CatBadge({ cat, size = 40 }: { cat: StatCat; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-xl leading-none" aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.5, background: tint(STAT_COLORS[cat], 18) }}>
      {STAT_EMOJI[cat]}
    </span>
  )
}

export function Chips({ chips }: { chips: { text: string; person?: string }[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {chips.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] leading-4 font-medium text-foreground/80">
          {c.person ? <span className="size-1.5 rounded-full" style={{ background: PERSON_COLORS[c.person] }} /> : null}
          {c.text}
        </span>
      ))}
    </span>
  )
}

/** 항목 한 줄: 분류 이모지 · 제목(+메모) · 칩 · 오른쪽 굵은 금액 */
export function ExpenseRow({ r, onClick, showDay, className }: { r: StatRow; onClick?: () => void; showDay?: boolean; className?: string }) {
  const d = describeExpense(r.e)
  const foreign = r.e.currency === FOREIGN
  const body = (
    <>
      <CatBadge cat={r.cat} size={38} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-semibold break-words">{d.title}</span>
        {d.note ? <span className="mt-0.5 block text-xs leading-snug break-words text-muted-foreground">{d.note}</span> : null}
        <span className="mt-1.5 flex flex-wrap items-center gap-1">
          {showDay && r.day !== '여행 전' ? <span className="rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium text-muted-foreground ring-1 ring-border">{r.day}</span> : null}
          <Chips chips={d.chips} />
        </span>
      </span>
      <span className="max-w-[45%] pl-1 text-right tabular-nums">
        <span className="block text-[17px] leading-tight font-extrabold">{foreign ? formatForeign(Number(r.e.amount) || 0) : formatBase(Number(r.e.amount) || 0)}</span>
        {foreign ? <span className={cn('block text-[11px] leading-snug', r.converted == null ? 'text-destructive' : 'text-muted-foreground')}>{r.converted == null ? '환율 필요' : '≈ ' + formatBase(r.converted)}</span> : null}
      </span>
    </>
  )
  const cls = cn('flex w-full min-w-0 items-start gap-3 px-3.5 py-3 text-left', className)
  return onClick
    ? <button type="button" onClick={onClick} className={cn(cls, 'transition active:bg-muted/60')}>{body}</button>
    : <div className={cls}>{body}</div>
}
