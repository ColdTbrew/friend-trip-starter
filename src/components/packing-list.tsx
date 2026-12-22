import { useVoter } from '@/lib/use-voter'
import * as React from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useTrip } from '@/lib/store'
import { uid } from '@/lib/trip'
import { cn } from '@/lib/utils'
import { PEOPLE, type PackingItem, type Person } from '@/lib/types'


function Row({ it }: { it: PackingItem }) {
  const { update, setEditing } = useTrip()
  const [editing, setEd] = React.useState(false)
  const [text, setText] = React.useState(it.text)
  const [confirm, setConfirm] = React.useState(false)
  React.useEffect(() => { if (!editing) setText(it.text) }, [it.text, editing])
  const commit = () => {
    setEd(false); setEditing(null)
    const t = text.trim()
    if (t && t !== it.text) update('packing', (d) => { const x = d.items.find((y) => y.id === it.id); if (x) x.text = t })
    else setText(it.text)
  }
  return (
    <li className={cn('flex min-h-16 items-center gap-3 rounded-2xl border bg-card px-3.5 py-2 shadow-xs transition', it.done && 'bg-muted/40')}>
      <Checkbox checked={it.done} className="size-6 rounded-lg data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500 [&_svg]:size-4"
        onCheckedChange={(c) => update('packing', (d) => { const x = d.items.find((y) => y.id === it.id); if (x) x.done = c === true })} aria-label={it.text} />
      {editing ? (
        <Input autoFocus value={text} className="h-11 flex-1 text-base" onChange={(e) => setText(e.target.value)}
          onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setText(it.text); setEd(false); setEditing(null) } }} />
      ) : (
        <button className={cn('min-w-0 flex-1 py-2 text-left text-[15px] leading-snug transition', it.done && 'text-muted-foreground line-through decoration-muted-foreground/60')}
          onClick={() => { setEd(true); setEditing('packing') }}>
          {it.text}
        </button>
      )}
      {confirm ? (
        <div className="flex gap-1">
          <Button size="sm" variant="destructive" className="h-9" onClick={() => update('packing', (d) => { d.items = d.items.filter((y) => y.id !== it.id) })}>삭제</Button>
          <Button size="icon" variant="ghost" className="size-9" onClick={() => setConfirm(false)} aria-label="취소"><X /></Button>
        </div>
      ) : (
        <Button size="icon" variant="ghost" className="size-10 shrink-0 rounded-full text-muted-foreground" onClick={() => setConfirm(true)} aria-label="삭제"><Trash2 className="size-4" /></Button>
      )}
    </li>
  )
}

export function PackingList() {
  const { s, update } = useTrip()
  const { voter, pick } = useVoter()
  const all = s.packing?.data.items ?? []
  const items = voter ? all.filter((i) => i.person === voter) : []
  const done = items.filter((i) => i.done).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0
  const [text, setText] = React.useState('')
  const todo = items.filter((i) => !i.done)
  const finished = items.filter((i) => i.done)
  const add = () => {
    const t = text.trim()
    if (!t || !voter) return
    update('packing', (d) => { d.items.push({ id: uid(), person: voter, text: t, done: false }) })
    setText('')
  }
  return (
    <div className="grid gap-4">
      <Card className="border-0 bg-gradient-to-br from-sky-600 to-indigo-500 text-white shadow-lg shadow-sky-500/20">
        <CardContent>
          <div className="text-sm text-white/85">챙길 짐 {voter ? `· ${voter}` : ''}</div>
          {voter ? (
            <div className="mt-1 flex items-end justify-between">
              <div className="text-3xl font-extrabold tabular-nums">{done}<span className="text-xl text-white/80"> / {items.length}</span></div>
              <div className="text-4xl font-black tabular-nums opacity-90">{pct}%</div>
            </div>
          ) : <div className="mt-1 text-xl font-bold">먼저 누구 짐인지 골라 주세요</div>}
          {voter ? (
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex items-center gap-2">
        <span className="text-[13px] text-muted-foreground">나는</span>
        {PEOPLE.map((p) => (
          <Button key={p} size="sm" variant={voter === p ? 'default' : 'outline'} className="h-8 rounded-full px-3" onClick={() => pick(p)}>{p}</Button>
        ))}
      </div>

      {!voter ? (
        <p className="text-sm text-muted-foreground">맛집에서 고른 이름이 있으면 그대로 쓰여요. 각자 폰에서 자기 이름을 고르면 짐 목록이 나뉘어 저장돼요.</p>
      ) : (
        <>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="짐 추가 (예: 렌즈)" className="h-12 flex-1 rounded-xl text-base" />
            <Button type="submit" size="lg" className="h-12 rounded-xl px-4" aria-label="추가"><Plus className="size-5" /></Button>
          </form>
          {todo.length > 0 && (
            <section className="grid gap-2">
              <h2 className="px-1 text-[13px] font-semibold text-muted-foreground">아직 {todo.length}</h2>
              <ul className="grid gap-2">{todo.map((it) => <Row key={it.id} it={it} />)}</ul>
            </section>
          )}
          {finished.length > 0 && (
            <section className="grid gap-2">
              <h2 className="px-1 text-[13px] font-semibold text-muted-foreground">챙김 {finished.length}</h2>
              <ul className="grid gap-2">{finished.map((it) => <Row key={it.id} it={it} />)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
