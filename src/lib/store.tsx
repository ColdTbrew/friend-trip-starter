import * as React from 'react'
import { toast } from 'sonner'
import { SECTIONS, type AllSections, type SectionData, type SectionName } from './types'
import { SNAP_KEY, readLastSync, writeLastSync } from './offline'

type Status = { saving: boolean; online: boolean; lastSync: number; needsLogin?: boolean; readOnly?: boolean }
type Ctx = {
  s: AllSections
  update: <K extends SectionName>(k: K, fn: (d: SectionData[K]) => void) => void
  refresh: (manual?: boolean) => Promise<void>
  setEditing: (k: SectionName | null) => void
  status: Status
}
const TripCtx = React.createContext<Ctx | null>(null)
export const useTrip = () => {
  const c = React.useContext(TripCtx)
  if (!c) throw new Error('TripProvider missing')
  return c
}

const POLL_MS = 20_000
// Behind Cloudflare Access an expired session turns API calls into a redirect to the login page (or a 401 from the Worker).
const loginLost = (r: Response) => r.type === 'opaqueredirect' || r.status === 401 || (r.status >= 300 && r.status < 400)
const SAVE_DELAY = 600

export function TripProvider({ initial, children }: { initial: AllSections; children: React.ReactNode }) {
  const [s, setS] = React.useState<AllSections>(initial)
  const sRef = React.useRef(s)
  sRef.current = s
  const timers = React.useRef<Partial<Record<SectionName, ReturnType<typeof setTimeout>>>>({})
  const inflight = React.useRef<Partial<Record<SectionName, boolean>>>({})
  const editing = React.useRef<SectionName | null>(null)
  const stale = React.useRef<Partial<AllSections>>({})
  const [status, setStatus] = React.useState<Status>({ saving: false, online: true, lastSync: Date.now(), readOnly: false })
  const gate = React.useRef({ readOnly: false })

  const applySections = (incoming: AllSections, onlyNewer: boolean) => {
    const changed: SectionName[] = []
    const next = { ...sRef.current } as AllSections
    for (const k of SECTIONS) {
      const sv = incoming[k]
      if (!sv || busy(k)) continue
      if (onlyNewer && sv.updatedAt <= sRef.current[k].updatedAt) continue
      if (editing.current === k) { (stale.current as any)[k] = sv; continue }
      ;(next as any)[k] = sv
      changed.push(k)
    }
    if (changed.length) {
      sRef.current = next
      setS(next)
    }
    return changed
  }

  const useSnapshot = (why: 'offline' | 'auth') => {
    try {
      const raw = localStorage.getItem(SNAP_KEY)
      if (!raw) return readLastSync()
      const snap = JSON.parse(raw) as { at: number; sections: AllSections }
      if (snap.sections) applySections(snap.sections, true)
      gate.current.readOnly = true
      const at = snap.at || readLastSync() || Date.now()
      setStatus((x) => ({ ...x, online: false, readOnly: true, needsLogin: why === 'auth' || x.needsLogin, lastSync: at, saving: false }))
      return at
    } catch {
      return readLastSync()
    }
  }

  const busy = (k: SectionName) => !!timers.current[k] || !!inflight.current[k]
  const anyBusy = () => SECTIONS.some(busy)

  const doSave = React.useCallback(async (k: SectionName) => {
    delete timers.current[k]
    inflight.current[k] = true
    setStatus((x) => ({ ...x, saving: true }))
    const cur = sRef.current[k]
    try {
      const r = await fetch(`/api/data/${k}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: cur.data, baseUpdatedAt: cur.updatedAt }),
        redirect: 'manual',
      })
      if (loginLost(r) || r.status === 503) {
        inflight.current[k] = false
        gate.current.readOnly = true
        setStatus((x) => ({ ...x, needsLogin: loginLost(r) || x.needsLogin, saving: false, online: false, readOnly: true }))
        toast.error('오프라인이라 지금은 볼 수만 있어요')
        return
      }
      if (!r.ok) throw new Error(String(r.status))
      const j = (await r.json()) as { updatedAt: number; overwrote: boolean }
      setS((p) => ({ ...p, [k]: { ...p[k], updatedAt: j.updatedAt } }))
      if (j.overwrote) toast.warning('저장했어요. 방금 상대방이 고친 내용과 겹쳤을 수 있으니 한 번 확인해 주세요.')
      inflight.current[k] = false
      setStatus({ saving: anyBusy(), online: true, lastSync: Date.now() })
    } catch {
      inflight.current[k] = false
      gate.current.readOnly = true
      setStatus((x) => ({ ...x, online: false, readOnly: true }))
      toast.error('저장하지 못했어요. 오프라인이면 볼 수만 있어요.')
    }
  }, [])

  const update = React.useCallback(<K extends SectionName>(k: K, fn: (d: SectionData[K]) => void) => {
    if (gate.current.readOnly) {
      toast.error('오프라인이라 지금은 볼 수만 있어요')
      return
    }
    setS((p) => {
      const data = structuredClone(p[k].data)
      fn(data)
      const next = { ...p, [k]: { ...p[k], data } }
      sRef.current = next
      return next
    })
    clearTimeout(timers.current[k])
    timers.current[k] = setTimeout(() => doSave(k), SAVE_DELAY)
    setStatus((x) => ({ ...x, saving: true }))
  }, [doSave])

  React.useEffect(() => {
    try {
      if (!localStorage.getItem(SNAP_KEY)) {
        const at = Date.now()
        localStorage.setItem(SNAP_KEY, JSON.stringify({ at, sections: initial }))
        writeLastSync(at)
        setStatus((x) => ({ ...x, lastSync: at }))
      }
    } catch {}
  }, [initial])

  const refresh = React.useCallback(async (manual?: boolean) => {
    try {
      const r = await fetch('/api/data', { cache: 'no-store', redirect: 'manual' })
      if (loginLost(r)) {
        useSnapshot('auth')
        setStatus((x) => ({ ...x, needsLogin: true, online: false, readOnly: true, saving: false }))
        gate.current.readOnly = true
        return
      }
      if (!r.ok) throw new Error(String(r.status))
      const j = (await r.json()) as { sections: AllSections }
      const cached = r.headers.get('X-Trip-Cache')
      const reason = r.headers.get('X-Trip-Cache-Reason')
      const cachedAt = Number(r.headers.get('X-Trip-Cache-At') || 0)
      const changed = applySections(j.sections, !cached)
      if (changed.length && !manual && !cached) toast('다른 사람이 고친 내용을 불러왔어요')
      if (manual && !cached) toast.success('최신 내용이에요')
      if (cached) {
        const at = cachedAt || readLastSync() || Date.now()
        gate.current.readOnly = true
        setStatus((x) => ({ ...x, online: false, readOnly: true, lastSync: at, needsLogin: reason === 'auth' || x.needsLogin, saving: false }))
        return
      }
      const at = Date.now()
      writeLastSync(at)
      try { localStorage.setItem(SNAP_KEY, JSON.stringify({ at, sections: j.sections })) } catch {}
      gate.current.readOnly = false
      setStatus({ saving: anyBusy(), online: true, lastSync: at, readOnly: false, needsLogin: false })
    } catch {
      useSnapshot('offline')
      setStatus((x) => ({ ...x, online: false, readOnly: true, saving: false }))
      gate.current.readOnly = true
      if (manual) toast.error('불러오지 못했어요. 저장된 일정을 보여 줄게요.')
    }
  }, [])

  const setEditing = React.useCallback((k: SectionName | null) => {
    const prev = editing.current
    editing.current = k
    if (!k && prev && stale.current[prev]) {
      const sv = stale.current[prev]!
      delete stale.current[prev]
      if (!busy(prev) && sv.updatedAt > sRef.current[prev].updatedAt) {
        setS((p) => ({ ...p, [prev]: sv }))
        toast('다른 사람이 고친 내용을 불러왔어요')
      }
    }
  }, [])

  React.useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    const id = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    const off = () => { gate.current.readOnly = true; setStatus((x) => ({ ...x, online: false, readOnly: true })) }
    const on = () => { refresh() }
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    if (typeof navigator !== 'undefined' && !navigator.onLine) off()
    const warn = (e: BeforeUnloadEvent) => { if (anyBusy()) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
      window.removeEventListener('offline', off)
      window.removeEventListener('online', on)
      window.removeEventListener('beforeunload', warn)
    }
  }, [refresh])

  return <TripCtx.Provider value={{ s, update, refresh, setEditing, status }}>{children}</TripCtx.Provider>
}
