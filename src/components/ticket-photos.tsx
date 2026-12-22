import { PEOPLE } from '@/lib/types'
import * as React from 'react'
import { ImagePlus, Trash2, X, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { compressTicket } from '@/lib/ticket-image'
import { fetchTicketList, loadTicketBlob, removeTicket, uploadTicket, type TicketMeta } from '@/lib/ticket-store'
import { cn } from '@/lib/utils'

export function TicketPhotos({ scheduleId, compact }: { scheduleId: string; compact?: boolean }) {
  const [items, setItems] = React.useState<TicketMeta[]>([])
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  const [draft, setDraft] = React.useState<{ preview: string; blob: Blob; width: number; height: number } | null>(null)
  const [label, setLabel] = React.useState('')
  const [view, setView] = React.useState<{ meta: TicketMeta; url: string; fromCache: boolean } | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const reload = React.useCallback(async () => {
    const list = await fetchTicketList(scheduleId)
    setItems(list)
  }, [scheduleId])

  React.useEffect(() => { void reload() }, [reload])
  React.useEffect(() => () => { if (draft) URL.revokeObjectURL(draft.preview) }, [draft])
  React.useEffect(() => () => { if (view) URL.revokeObjectURL(view.url) }, [view])

  const onPick = async (f: File | undefined) => {
    setErr('')
    if (!f) return
    setBusy(true)
    try {
      const out = await compressTicket(f)
      const preview = URL.createObjectURL(out.blob)
      if (draft) URL.revokeObjectURL(draft.preview)
      setDraft({ preview, blob: out.blob, width: out.width, height: out.height })
    } catch (e) {
      setErr(e instanceof Error ? e.message : '사진을 읽지 못했어요')
    } finally { setBusy(false) }
  }

  const save = async () => {
    if (!draft) return
    setBusy(true)
    setErr('')
    try {
      await uploadTicket(scheduleId, label.trim() || '승차권', draft.blob, draft.width, draft.height)
      URL.revokeObjectURL(draft.preview)
      setDraft(null)
      setLabel('')
      await reload()
    } catch (e) {
      setErr(e instanceof Error ? e.message : '올리지 못했어요')
    } finally { setBusy(false) }
  }

  const open = async (meta: TicketMeta) => {
    setErr('')
    try {
      if (view) URL.revokeObjectURL(view.url)
      const loaded = await loadTicketBlob(meta.id)
      setView({ meta, url: loaded.url, fromCache: loaded.fromCache })
      try { await navigator.wakeLock?.request('screen') } catch {}
    } catch (e) {
      setErr(e instanceof Error ? e.message : '사진을 열지 못했어요')
    }
  }

  const del = async () => {
    if (!view) return
    if (!confirm('이 승차권 사진을 지울까요?')) return
    setBusy(true)
    try {
      await removeTicket(view.meta.id, scheduleId)
      URL.revokeObjectURL(view.url)
      setView(null)
      await reload()
    } catch (e) {
      setErr(e instanceof Error ? e.message : '지우지 못했어요')
    } finally { setBusy(false) }
  }

  return (
    <div className={cn('px-3 pb-3', compact && 'px-0 pb-0 pt-3')} onClick={(e) => e.stopPropagation()}>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {items.map((it) => (
            <button key={it.id} type="button" onClick={() => void open(it)}
              className="flex max-w-full items-center gap-2 rounded-xl border bg-background px-1.5 py-1.5 text-left shadow-xs active:scale-[0.98]">
              <Thumb id={it.id} alt={it.label} />
              <span className="max-w-24 truncate pr-1 text-[12px] font-medium">{it.label || '승차권'}</span>
            </button>
          ))}
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void onPick(f) }} />
      <Button type="button" variant="outline" size="sm"
        className="mt-2 h-9 rounded-full text-[13px]"
        disabled={busy}
        onClick={() => fileRef.current?.click()}>
        <ImagePlus className="size-4" /> 승차권/티켓 사진 넣기
      </Button>
      {err ? <div className="mt-1.5 text-[12px] text-destructive">{err}</div> : null}

      {draft && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => { if (!busy) { URL.revokeObjectURL(draft.preview); setDraft(null) } }}>
          <div className="w-full max-w-sm rounded-3xl bg-background p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-base font-bold">승차권 사진 올리기</div>
            <img src={draft.preview} alt="" className="mt-3 max-h-56 w-full rounded-2xl object-contain bg-white" />
            <label className="mt-3 block text-[13px] font-medium text-muted-foreground">사진 이름 (선택)</label>
            <Input className="mt-1 h-11 text-base" value={label} placeholder={PEOPLE[0] + ' 탑승권'} onChange={(e) => setLabel(e.target.value)} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11 rounded-full" disabled={busy} onClick={() => { URL.revokeObjectURL(draft.preview); setDraft(null) }}>취소</Button>
              <Button type="button" className="h-11 rounded-full" disabled={busy} onClick={() => void save()}>{busy ? '올리는 중…' : '올리기'}</Button>
            </div>
          </div>
        </div>
      )}

      {view && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white text-neutral-900" role="dialog" aria-label={view.meta.label || '승차권'}>
          <div className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
            <button type="button" className="flex size-10 items-center justify-center rounded-full bg-neutral-100" aria-label="닫기" onClick={() => { URL.revokeObjectURL(view.url); setView(null) }}>
              <X className="size-5" />
            </button>
            <div className="min-w-0 flex-1 text-center text-[15px] font-semibold">{view.meta.label || '승차권'}</div>
            <button type="button" className="flex size-10 items-center justify-center rounded-full bg-neutral-100 text-red-600" aria-label="삭제" disabled={busy} onClick={() => void del()}>
              <Trash2 className="size-5" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-4 pb-2 text-[13px] text-neutral-600">
            <Sun className="size-4 shrink-0" />
            화면을 가장 밝게 한 뒤 단말기에 보여 주세요
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center bg-white px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <img src={view.url} alt={view.meta.label || '승차권'} className="max-h-full max-w-full object-contain bg-white" />
          </div>
        </div>
      )}
    </div>
  )
}

function Thumb({ id, alt }: { id: string; alt: string }) {
  const [url, setUrl] = React.useState('')
  React.useEffect(() => {
    let u = ''
    let cancel = false
    void loadTicketBlob(id).then((r) => {
      if (cancel) { URL.revokeObjectURL(r.url); return }
      u = r.url
      setUrl(r.url)
    }).catch(() => {})
    return () => { cancel = true; if (u) URL.revokeObjectURL(u) }
  }, [id])
  return (
    <span className="block size-12 overflow-hidden rounded-lg bg-neutral-100">
      {url ? <img src={url} alt={alt} className="size-12 object-cover" /> : null}
    </span>
  )
}
