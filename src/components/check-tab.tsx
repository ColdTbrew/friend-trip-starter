import * as React from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useTrip } from '@/lib/store'
import { uid } from '@/lib/trip'
import { cn } from '@/lib/utils'
import type { CheckItem } from '@/lib/types'
import { PackingList } from './packing-list'
import { useTab } from './app-shell'

function Row({ it }: { it: CheckItem }) {
  const { update, setEditing } = useTrip()
  const [editing, setEd] = React.useState(false)
  const [text, setText] = React.useState(it.text)
  const [confirm, setConfirm] = React.useState(false)
  React.useEffect(() => { if (!editing) setText(it.text) }, [it.text, editing])
  const commit = () => {
    setEd(false); setEditing(null)
    const t = text.trim()
    if (t && t !== it.text) update('checklist', (d) => { const x = d.items.find((y) => y.id === it.id); if (x) x.text = t })
    else setText(it.text)
  }
  return (
    <li className={cn('flex min-h-16 items-center gap-3 rounded-2xl border bg-card px-3.5 py-2 shadow-xs transition', it.done && 'bg-muted/40')}>
      <Checkbox checked={it.done} className="size-6 rounded-lg data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500 [&_svg]:size-4"
        onCheckedChange={(c) => update('checklist', (d) => { const x = d.items.find((y) => y.id === it.id); if (x) x.done = c === true })} aria-label={it.text} />
      {editing ? (
        <Input autoFocus value={text} className="h-11 flex-1 text-base" onChange={(e) => setText(e.target.value)}
          onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setText(it.text); setEd(false); setEditing(null) } }} />
      ) : (
        <button className={cn('min-w-0 flex-1 py-2 text-left text-[15px] leading-snug transition', it.done && 'text-muted-foreground line-through decoration-muted-foreground/60')}
          onClick={() => { setEd(true); setEditing('checklist') }}>
          {it.text}
        </button>
      )}
      {confirm ? (
        <div className="flex gap-1">
          <Button size="sm" variant="destructive" className="h-9" onClick={() => update('checklist', (d) => { d.items = d.items.filter((y) => y.id !== it.id) })}>삭제</Button>
          <Button size="icon" variant="ghost" className="size-9" onClick={() => setConfirm(false)} aria-label="취소"><X /></Button>
        </div>
      ) : (
        <Button size="icon" variant="ghost" className="size-10 shrink-0 rounded-full text-muted-foreground" onClick={() => setConfirm(true)} aria-label="삭제"><Trash2 className="size-4" /></Button>
      )}
    </li>
  )
}

export function CheckTab() {
  const { view, go } = useTab()
  const packing = view === 'packing'
  const { s, update } = useTrip()
  const items = s.checklist.data.items
  const done = items.filter((i) => i.done).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0
  const [text, setText] = React.useState('')
  const todo = items.filter((i) => !i.done)
  const finished = items.filter((i) => i.done)
  const add = () => {
    const t = text.trim()
    if (!t) return
    update('checklist', (d) => { d.items.push({ id: uid(), text: t, done: false }) })
    setText('')
  }
  return (
    <div className="grid gap-4">
      <div className="flex gap-1.5">
        <Button size="sm" variant={!packing ? 'default' : 'outline'} className="h-8 rounded-full px-3" onClick={() => go('check')}>준비</Button>
        <Button size="sm" variant={packing ? 'default' : 'outline'} className="h-8 rounded-full px-3" onClick={() => go('check', 'packing')}>짐</Button>
      </div>
      {packing ? <PackingList /> : <PrepList items={items} done={done} pct={pct} text={text} setText={setText} todo={todo} finished={finished} add={add} />}
    </div>
  )
}

function PrepList({ items, done, pct, text, setText, todo, finished, add }: {
  items: CheckItem[]; done: number; pct: number; text: string; setText: (v: string) => void
  todo: CheckItem[]; finished: CheckItem[]; add: () => void
}) {
  return (
    <div className="grid gap-4">
      <Card className="bg-gradient-to-br from-emerald-500 to-teal-500 text-white border-0 shadow-lg shadow-emerald-500/20">
        <CardContent>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-sm text-white/85">여행 준비</div>
              <div className="text-3xl font-extrabold tabular-nums">{done}<span className="text-xl text-white/80"> / {items.length}</span></div>
            </div>
            <div className="text-4xl font-black tabular-nums opacity-90">{pct}%</div>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </CardContent>
      </Card>

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="할 일 추가 (예: 보조배터리)" className="h-12 flex-1 rounded-xl text-base" />
        <Button type="submit" size="lg" className="h-12 rounded-xl px-4" aria-label="추가"><Plus className="size-5" /></Button>
      </form>

      {todo.length > 0 && (
        <section className="grid gap-2">
          <h2 className="px-1 text-[13px] font-semibold text-muted-foreground">해야 할 일 {todo.length}</h2>
          <ul className="grid gap-2">{todo.map((it) => <Row key={it.id} it={it} />)}</ul>
        </section>
      )}
      {finished.length > 0 && (
        <section className="grid gap-2">
          <h2 className="px-1 text-[13px] font-semibold text-muted-foreground">완료 {finished.length}</h2>
          <ul className="grid gap-2">{finished.map((it) => <Row key={it.id} it={it} />)}</ul>
        </section>
      )}
      <p className="px-1 text-center text-xs text-muted-foreground">글자를 누르면 바로 고칠 수 있어요</p>
    </div>
  )
}
