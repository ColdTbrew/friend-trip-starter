import { BASE, FOREIGN, DAYS } from '@/lib/trip-config'
import * as React from 'react'
import { ArrowRight, Plus, Receipt } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTrip } from '@/lib/store'
import { PEOPLE, type Expense } from '@/lib/types'
import { settlement, uid, formatBase } from '@/lib/trip'
import { buildStats, dayLabel, roundParts } from '@/lib/expense-stats'
import { useFx } from '@/lib/live'
import { QuickAddFab } from './quick-add'
import { cn } from '@/lib/utils'
import { EditDrawer, Field } from './edit-drawer'
import { ExpenseStats } from './expense-stats'
import { ExpenseRow } from './expense-bits'
import { useTab } from './app-shell'

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-xl bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)}
          className={cn('h-10 rounded-lg text-sm font-semibold transition', value === o.v ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function MoneyTab() {
  const { s, update } = useTrip()
  const ex = s.expenses.data
  const { data: fx } = useFx()
  const live = fx?.per100 ?? null
  const st = settlement(ex, live)
  const [edit, setEdit] = React.useState<(Omit<Expense, 'amount'> & { amount: string }) | null>(null)
  const [isNew, setIsNew] = React.useState(false)
  const [rate, setRate] = React.useState(ex.rate)
  React.useEffect(() => setRate(ex.rate), [ex.rate])
  const { view, go } = useTab()
  const stats = view === 'stats'
  const grouped = React.useMemo(() => {
    const b = buildStats(ex, live)
    const shown = roundParts(b.days.map((d) => d.total), b.total)
    return b.days.map((d, i) => ({ day: d.day, total: shown[i], rows: b.rows.filter((r) => r.day === d.day) }))
  }, [ex, live])
  const groups = grouped

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 pb-14 [overflow-wrap:anywhere]">
      <Seg value={stats ? 'stats' : 'list'} options={[{ v: 'list', label: '내역 · 정산' }, { v: 'stats', label: '사용 영역별 통계' }]}
        onChange={(v) => go('money', v === 'stats' ? 'stats' : undefined)} />
      {stats ? <ExpenseStats /> : <>
      <Card className="border-0 min-w-0 bg-gradient-to-br from-zinc-900 to-zinc-700 text-white shadow-lg dark:from-zinc-800 dark:to-zinc-900">
        <CardContent>
          <div className="text-sm text-white/70">정산 결과</div>
          {st.amt ? (
            <>
              <div className="mt-1 flex items-center gap-2 text-lg font-semibold">{st.from} <ArrowRight className="size-4" /> {st.to}</div>
              <div className="text-[34px] leading-tight font-extrabold tracking-tight tabular-nums">{formatBase(st.amt)}</div>
            </>
          ) : <div className="mt-1 text-2xl font-bold">정산할 금액 없음</div>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {PEOPLE.map((p) => (
              <div key={p} className="min-w-0 rounded-2xl bg-white/10 px-3 py-2.5">
                <div className="text-xs text-white/70">{p}</div>
                <div className="text-sm leading-snug">낸 돈 <b className="tabular-nums ">{formatBase(st.paid[p] || 0)}</b></div>
                <div className="text-sm leading-snug">부담 <b className="tabular-nums ">{formatBase(st.owe[p] || 0)}</b></div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-white/60">공동 경비 합계 {formatBase(st.total)}{st.missing ? ` · 환율 없는 외화 항목 ${st.missing}개 제외` : ''}</div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between px-1">
        <h2 className="text-lg font-extrabold">경비 내역 <span className="text-sm font-semibold text-muted-foreground">{ex.items.length}건</span></h2>
        <Button size="sm" className="h-9 rounded-full" onClick={() => { setIsNew(true); setEdit({ id: uid(), item: '', amount: '', currency: FOREIGN, rate: '', payer: PEOPLE[0], split: 'both' }) }}><Plus /> 추가</Button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4" data-testid="expense-groups">
        {groups.map((g) => (
          <section key={g.day} className="min-w-0" data-day={g.day}>
            <div className="sticky z-20 -mx-4 flex items-center justify-between gap-2 bg-background/90 px-5 py-2 backdrop-blur-md" style={{ top: 'calc(3.5rem + env(safe-area-inset-top))' }}>
              <h3 className="text-[15px] font-extrabold">{dayLabel(g.day)} <span className="text-xs font-medium text-muted-foreground">{g.rows.length}건</span></h3>
              <span className="text-sm font-bold tabular-nums" data-testid="group-total">{formatBase(g.total)}</span>
            </div>
            <div className="mt-1 overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="divide-y">
                {g.rows.map((r) => (
                  <ExpenseRow key={r.e.id} r={r} onClick={() => { setIsNew(false); setEdit({ ...r.e, amount: String(r.e.amount) }) }} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className="px-1 pt-2 text-xs font-semibold text-muted-foreground">환율 설정</div>
      <Card className="min-w-0 py-4">
        <CardContent className="grid gap-3">
          <div>
            <div className="text-[13px] font-medium text-muted-foreground">실시간 환율</div>
            {fx?.ok && live != null ? (
              <div className="mt-0.5 flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0 max-w-full">
                  <div className="text-2xl font-extrabold tabular-nums">100 {FOREIGN} = {live.toLocaleString('ko-KR')} {BASE}</div>
                  <div className="text-[11px] break-words text-muted-foreground">{fx.sourceLabel}{fx.updatedAt ? ` · ${fx.updatedAt}` : ''} · 1시간 캐시</div>
                </div>
                <Button size="sm" variant="outline" className="h-8 rounded-full" onClick={() => { const v = String(live); setRate(v); update('expenses', (d) => { d.rate = v }) }}>이 환율 쓰기</Button>
              </div>
            ) : (
              <div className="mt-1 text-sm text-muted-foreground">환율을 아직 못 불러왔어요. 아래에 직접 넣을 수 있어요.</div>
            )}
          </div>
          <Field label={`기본 환율 (100 ${FOREIGN}당 ${BASE})`} hint={ex.rate ? '직접 넣은 값이 실시간 환율보다 우선이에요. 비우면 실시간 환율로 정산해요.' : '비워 두면 실시간 환율로 정산해요. 트래블카드 환율이 있으면 여기에 넣으세요.'}>
            <div className="relative">
              <Input inputMode="decimal" value={rate} placeholder={live != null ? String(live) : '예: 트래블카드 환전 환율'} className="h-12 pr-32 text-base"
                onChange={(e) => setRate(e.target.value)} onBlur={() => rate.trim() !== ex.rate && update('expenses', (d) => { d.rate = rate.trim() })} />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{BASE}/100 {FOREIGN}</span>
            </div>
          </Field>
          {ex.rate ? <button type="button" className="justify-self-start text-xs text-muted-foreground underline" onClick={() => { setRate(''); update('expenses', (d) => { d.rate = '' }) }}>직접 환율 지우고 실시간 쓰기</button> : null}
        </CardContent>
      </Card>

      <EditDrawer
        open={!!edit} onOpenChange={(o) => !o && setEdit(null)} section="expenses"
        title={isNew ? '경비 추가' : '경비 고치기'}
        onSave={() => {
          if (!edit) return
          const a = Number(String(edit.amount).replace(/,/g, ''))
          if (!edit.item.trim() || !(a > 0)) { alert('항목과 금액을 넣어 주세요'); return false }
          const e: Expense = { ...edit, item: edit.item.trim(), amount: a, rate: edit.rate.trim() }
          update('expenses', (d) => { const i = d.items.findIndex((x) => x.id === e.id); if (i >= 0) d.items[i] = e; else d.items.push(e) })
        }}
        onDelete={isNew ? undefined : () => edit && update('expenses', (d) => { d.items = d.items.filter((x) => x.id !== edit.id) })}
      >
        {edit && (
          <>
            <Field label="항목" hint="맨 앞에 월/일을 적으면 날짜별로 묶여요."><Input className="h-12 text-base" value={edit.item} placeholder={`예: ${DAYS[0].label} 저녁 이자카야`} onChange={(e) => setEdit({ ...edit, item: e.target.value })} /></Field>
            <Field label="통화"><Seg value={edit.currency} options={[FOREIGN, BASE].map(v => ({ v, label: v }))} onChange={(currency) => setEdit({ ...edit, currency })} /></Field>
            <Field label="금액">
              <div className="relative">
                <Input inputMode="decimal" className="h-14 pr-16 text-2xl font-bold tabular-nums" value={edit.amount} placeholder="0" onChange={(e) => setEdit({ ...edit, amount: e.target.value })} />
                <span className="absolute top-1/2 right-3 -translate-y-1/2 text-lg text-muted-foreground">{edit.currency}</span>
              </div>
            </Field>
            {edit.currency === FOREIGN && (
              <Field label={`환율 (100 ${FOREIGN}당 ${BASE}, 선택)`} hint={ex.rate ? `비우면 기본 환율 ${ex.rate} ${BASE}을 써요.` : '기본 환율이 아직 없어요. 여기나 경비 화면에서 넣어 주세요.'}>
                <Input inputMode="decimal" className="h-12 text-base" value={edit.rate} placeholder={ex.rate || '예: 920'} onChange={(e) => setEdit({ ...edit, rate: e.target.value })} />
              </Field>
            )}
            <Field label="낸 사람"><Seg value={edit.payer} options={PEOPLE.map((p) => ({ v: p, label: p }))} onChange={(payer) => setEdit({ ...edit, payer })} /></Field>
            <Field label="나누기"><Seg value={edit.split} options={[{ v: 'both', label: '반반' }, ...PEOPLE.map((p) => ({ v: p, label: `${p}만` }))]} onChange={(split) => setEdit({ ...edit, split })} /></Field>
          </>
        )}
      </EditDrawer>
      </>}
      <QuickAddFab />
    </div>
  )
}
