import { BASE, FOREIGN, DAYS } from '@/lib/trip-config'
import * as React from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { EXPENSE_CATS, PEOPLE, type Expense, type ExpenseCat, type Person } from '@/lib/types'
import { useFx, usePreviewDay, tripClock } from '@/lib/live'
import { uid, formatBase, formatForeign } from '@/lib/trip'
import { useTrip } from '@/lib/store'
import { cn } from '@/lib/utils'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'] as const

export function QuickAddFab() {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button className="fixed right-4 z-30 h-11 rounded-full px-4 text-sm shadow-lg"
        style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
        onClick={() => setOpen(true)} aria-label="경비 빠른 입력">
        <Plus className="size-4" /> 입력
      </Button>
      <QuickAddDrawer open={open} onOpenChange={setOpen} />
    </>
  )
}

export function QuickAddDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { s, update } = useTrip()
  const { data: fx } = useFx()
  const live = fx?.per100 ?? null
  const { preview } = usePreviewDay()
  const day = DAYS.find(d => d.date === tripClock(preview).viewDate)
  const effective = Number(s.expenses.data.rate) || live
  const [amount, setAmount] = React.useState('')
  const [currency, setCurrency] = React.useState<string>(FOREIGN)
  const [payer, setPayer] = React.useState<Person>(PEOPLE[0])
  const [split, setSplit] = React.useState<'both' | Person>('both')
  const [cat, setCat] = React.useState<ExpenseCat>('식사')
  const [item, setItem] = React.useState('')

  const reset = () => { setAmount(''); setItem(''); setCurrency(FOREIGN); setCat('식사'); setSplit('both') }
  const n = Number(amount) || 0
  const converted = currency === BASE ? n : effective ? (n * effective) / 100 : null

  const tap = (k: string) => {
    if (k === '⌫') setAmount((a) => a.slice(0, -1))
    else if (amount.length < 9) setAmount((a) => (a === '0' ? k.replace(/^0+/, '') || '0' : a + k).replace(/^00/, '0'))
  }

  const save = () => {
    if (!(n > 0)) return
    const e: Expense = {
      id: uid(),
      item: (day && !/^\d{1,2}\/\d{1,2}/.test(item.trim()) ? day.label + ' ' : '') + (item.trim() || cat),
      amount: n,
      currency,
      rate: '',
      payer,
      split,
      category: cat,
    }
    update('expenses', (d) => { d.items.push(e) })
    reset()
    onOpenChange(false)
  }

  return (
    <Drawer open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
      <DrawerContent className="mx-auto max-w-xl">
        <DrawerHeader className="text-left">
          <DrawerTitle>경비 빠른 입력</DrawerTitle>
        </DrawerHeader>
        <div className="grid gap-3 px-4 pb-2">
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {[FOREIGN, BASE].map((c) => (
              <button key={c} type="button" onClick={() => setCurrency(c)}
                className={cn('h-10 flex-1 rounded-lg text-sm font-semibold', currency === c ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
                {c}
              </button>
            ))}
          </div>
          <div className="text-center">
            <div className="text-[40px] leading-none font-extrabold tabular-nums tracking-tight">
              {currency === FOREIGN ? formatForeign(n) : formatBase(n)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {currency === FOREIGN ? (converted != null ? `≈ ${formatBase(converted)}` : '환율을 아직 못 썼어요') : '기준 통화로 바로 정산에 넣어요'}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {KEYS.map((k) => (
              <button key={k} type="button" onClick={() => tap(k)}
                className="h-14 rounded-2xl bg-muted text-xl font-bold tabular-nums active:bg-muted/70">
                {k}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXPENSE_CATS.map((c) => (
              <button key={c} type="button" onClick={() => setCat(c)}
                className={cn('h-8 rounded-full px-3 text-[13px] font-semibold', cat === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                {c}
              </button>
            ))}
          </div>
          <Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="어디에 썼는지 (선택, 비우면 분류 이름)" className="h-11 text-base" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-[12px] text-muted-foreground">낸 사람</div>
              <div className="flex gap-1 rounded-xl bg-muted p-1">
                {PEOPLE.map((p) => (
                  <button key={p} type="button" onClick={() => setPayer(p)}
                    className={cn('h-9 flex-1 rounded-lg text-sm font-semibold', payer === p ? 'bg-background shadow-sm' : 'text-muted-foreground')}>{p}</button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1 text-[12px] text-muted-foreground">나누기</div>
              <div className="flex gap-1 rounded-xl bg-muted p-1">
                {([{ v: 'both' as const, l: '반반' }, ...PEOPLE.map((p) => ({ v: p, l: `${p}만` }))]).map((o) => (
                  <button key={o.v} type="button" onClick={() => setSplit(o.v)}
                    className={cn('h-9 flex-1 rounded-lg text-[12px] font-semibold', split === o.v ? 'bg-background shadow-sm' : 'text-muted-foreground')}>{o.l}</button>
                ))}
              </div>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {day ? day.label + ' 내역에 저장해요.' : '항목 앞에 월/일을 쓰면 날짜별로 묶여요. 비우면 여행 전으로 저장해요.'}
          </p>
        </div>
        <DrawerFooter>
          <Button size="lg" className="h-12 rounded-full" disabled={!(n > 0)} onClick={save}>정산에 넣기</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

