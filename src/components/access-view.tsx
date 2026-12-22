import { formatForeign } from '@/lib/trip'
import * as React from 'react'
import { ChevronDown, ExternalLink, Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import transport from '@/data/transport.json'
import { cn } from '@/lib/utils'

type Opt = { name: string; fare: number; duration: string; transfers: string; walk: string; note: string }

function OptCard({ o, defaultOpen }: { o: Opt; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(!!defaultOpen)
  const rec = o.name.includes('추천')
  return (
    <Card className={cn('gap-0 py-0 transition', rec && 'border-primary/40 ring-1 ring-primary/20')}>
      <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => setOpen(!open)}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {rec && <Badge className="h-5 rounded-full px-1.5 text-[10px]"><Sparkles className="size-3" />추천</Badge>}
            <span className="font-semibold leading-snug">{o.name.replace(' (추천)', '')}</span>
          </div>
          <div className="mt-1 text-[13px] text-muted-foreground">{o.duration}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-bold tabular-nums">{formatForeign(o.fare * 2)}</div>
          <div className="text-[11px] text-muted-foreground">2인</div>
        </div>
        <ChevronDown className={cn('mt-1 size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <CardContent className="grid gap-2 border-t px-4 py-3 text-sm">
          <div className="flex gap-3"><span className="w-12 shrink-0 text-muted-foreground">1인</span><span>{formatForeign(o.fare)}</span></div>
          <div className="flex gap-3"><span className="w-12 shrink-0 text-muted-foreground">환승</span><span>{o.transfers}</span></div>
          <div className="flex gap-3"><span className="w-12 shrink-0 text-muted-foreground">도보</span><span>{o.walk}</span></div>
          <div className="flex gap-3"><span className="w-12 shrink-0 text-muted-foreground">메모</span><span className="leading-relaxed">{o.note}</span></div>
        </CardContent>
      )}
    </Card>
  )
}

export function AccessView() {
  return (
    <div className="grid gap-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="grid gap-2 text-sm">
          <div className="font-semibold">{transport.rec}</div>
          <div className="text-muted-foreground">{transport.intro}</div>
        </CardContent>
      </Card>
      {transport.groups.map((g, gi) => (
        <section key={g.h} className="grid gap-2">
          <h2 className="px-1 text-[15px] font-bold">{g.h}</h2>
          {g.opts.map((o, i) => <OptCard key={o.name} o={o} defaultOpen={gi === 0 && i === 0} />)}
        </section>
      ))}
      <Card>
        <CardContent className="grid gap-1">
          {transport.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener" className="flex items-center justify-between py-2 text-sm font-medium text-primary">
              {l.t}<ExternalLink className="size-4" />
            </a>
          ))}
          <p className="pt-1 text-xs text-muted-foreground">{transport.note}</p>
        </CardContent>
      </Card>
    </div>
  )
}
