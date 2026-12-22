import { trip } from '@/lib/trip-config'
import * as React from 'react'
import { Download, Map as MapIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { downloadTiles, tileCacheStats, TILE_STAT_KEY, type TileProgress } from '@/lib/offline'
import { MAX_BYTES, MAX_TILES } from '@/lib/tiles'

function mb(n: number) {
  return (n / (1024 * 1024)).toFixed(1)
}

export function OfflineTilesCard() {
  const [prog, setProg] = React.useState<TileProgress | null>(null)
  const [stat, setStat] = React.useState<{ bytes: number; entries: number } | null>(null)
  const abort = React.useRef<AbortController | null>(null)

  React.useEffect(() => {
    tileCacheStats().then(setStat).catch(() => {})
    try {
      const raw = localStorage.getItem(TILE_STAT_KEY)
      if (raw && !stat) { /* last download hint */ }
    } catch {}
  }, [])

  const start = async () => {
    abort.current?.abort()
    const ac = new AbortController()
    abort.current = ac
    setProg({ done: 0, total: 0, bytes: 0, phase: '준비' })
    try {
      const s = await downloadTiles(setProg, ac.signal)
      setStat({ bytes: s.bytes, entries: s.tiles })
    } catch (e) {
      setProg((p) => ({ ...(p || { done: 0, total: 0, bytes: 0, phase: '오류' }), finished: true, error: e instanceof Error ? e.message : '실패했어요' }))
    }
  }

  const pct = prog && prog.total ? Math.min(100, Math.round((prog.done / prog.total) * 100)) : 0
  const ready = stat && stat.entries > 0 && !prog

  return (
    <Card>
      <CardContent className="grid gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-700 dark:text-sky-400"><MapIcon className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">오프라인용 지도</div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
              {trip.city} 중심부와 공항에서 숙소까지의 지도를 받아요. OpenFreeMap 약관에 따라 한 번에 최대 {MAX_TILES.toLocaleString()}장·{mb(MAX_BYTES)}MB, 동시에 4개까지 받습니다.
            </p>
            {ready ? <div className="mt-1 text-[13px] text-muted-foreground">받아 둔 지도 {stat.entries.toLocaleString()}개 · {mb(stat.bytes)}MB</div> : null}
          </div>
        </div>
        {prog && !prog.finished && (
          <div>
            <div className="mb-1 flex justify-between text-[12px] text-muted-foreground">
              <span>{prog.phase}</span>
              <span className="tabular-nums">{prog.done} / {prog.total} · {mb(prog.bytes)}MB</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        {prog?.finished && (
          <p className="text-[13px] text-muted-foreground">
            {prog.error ? prog.error : `다 받았어요. ${prog.done.toLocaleString()}개 · ${mb(prog.bytes)}MB`}
          </p>
        )}
        <Button size="lg" className="h-12 rounded-xl" disabled={!!prog && !prog.finished} onClick={start}>
          <Download className="size-5" /> {stat?.entries ? '오프라인용 지도 다시 받기' : '오프라인용 지도 받기'}
        </Button>
      </CardContent>
    </Card>
  )
}
