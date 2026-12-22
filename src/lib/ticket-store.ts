export type TicketMeta = {
  id: string
  schedule_id: string
  label: string
  mime: string
  width: number | null
  height: number | null
  size: number
  created_at: number
}

const DB_NAME = 'friend-trip-tickets'
const DB_VER = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('lists')) db.createObjectStore('lists', { keyPath: 'scheduleId' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function idbReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function withStore<T>(name: 'images' | 'lists', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | Promise<T>): Promise<T> {
  const db = await openDb()
  try {
    const tx = db.transaction(name, mode)
    const s = tx.objectStore(name)
    const out = fn(s)
    const val = out instanceof Promise ? await out : await idbReq(out)
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    return val
  } finally {
    db.close()
  }
}

export async function idbPutList(scheduleId: string, items: TicketMeta[]) {
  try { await withStore('lists', 'readwrite', (s) => s.put({ scheduleId, items, at: Date.now() })) } catch {}
}

export async function idbGetList(scheduleId: string): Promise<TicketMeta[] | null> {
  try {
    const row = await withStore<{ scheduleId: string; items: TicketMeta[] } | undefined>('lists', 'readonly', (s) => s.get(scheduleId))
    return row?.items ?? null
  } catch { return null }
}

export async function idbPutImage(id: string, blob: Blob, meta?: Partial<TicketMeta>) {
  try { await withStore('images', 'readwrite', (s) => s.put({ id, blob, mime: blob.type, ...meta, at: Date.now() })) } catch {}
}

export async function idbGetImage(id: string): Promise<{ blob: Blob; mime: string } | null> {
  try {
    const row = await withStore<{ blob: Blob; mime?: string } | undefined>('images', 'readonly', (s) => s.get(id))
    return row?.blob ? { blob: row.blob, mime: row.mime || row.blob.type } : null
  } catch { return null }
}

export async function idbDeleteImage(id: string) {
  try { await withStore('images', 'readwrite', (s) => s.delete(id)) } catch {}
}

function isValidImage(r: Response) {
  if (!r.ok || r.status !== 200 || r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400)) return false
  const ct = (r.headers.get('content-type') || '').toLowerCase()
  return /^image\/(jpeg|jpg|png|webp)\b/.test(ct) && !ct.includes('text/html')
}

export async function fetchTicketList(scheduleId?: string): Promise<TicketMeta[]> {
  const q = scheduleId ? `?schedule_id=${encodeURIComponent(scheduleId)}` : ''
  try {
    const r = await fetch(`/api/tickets${q}`, { cache: 'no-store', credentials: 'include' })
    const ct = r.headers.get('content-type') || ''
    if (!r.ok || !ct.includes('application/json')) throw new Error('login')
    const j = await r.json() as { items?: TicketMeta[] }
    const items = Array.isArray(j.items) ? j.items : []
    if (scheduleId) await idbPutList(scheduleId, items)
    else {
      const by = new Map<string, TicketMeta[]>()
      for (const it of items) {
        const arr = by.get(it.schedule_id) || []
        arr.push(it)
        by.set(it.schedule_id, arr)
      }
      for (const [id, arr] of by) await idbPutList(id, arr)
    }
    return items
  } catch {
    if (scheduleId) return (await idbGetList(scheduleId)) || []
    return []
  }
}

export async function loadTicketBlob(id: string): Promise<{ blob: Blob; url: string; fromCache: boolean }> {
  try {
    const r = await fetch(`/api/tickets/${encodeURIComponent(id)}`, { cache: 'no-store', credentials: 'include' })
    if (isValidImage(r)) {
      const blob = await r.blob()
      await idbPutImage(id, blob)
      return { blob, url: URL.createObjectURL(blob), fromCache: false }
    }
  } catch {}
  const hit = await idbGetImage(id)
  if (hit) return { blob: hit.blob, url: URL.createObjectURL(hit.blob), fromCache: true }
  throw new Error('사진을 불러오지 못했어요')
}

export async function uploadTicket(scheduleId: string, label: string, blob: Blob, width: number, height: number): Promise<TicketMeta> {
  const fd = new FormData()
  fd.set('schedule_id', scheduleId)
  fd.set('label', label)
  fd.set('width', String(width))
  fd.set('height', String(height))
  fd.set('file', blob, blob.type === 'image/webp' ? 'ticket.webp' : blob.type === 'image/png' ? 'ticket.png' : 'ticket.jpg')
  const r = await fetch('/api/tickets', { method: 'POST', body: fd, credentials: 'include' })
  const j = await r.json().catch(() => ({})) as { ok?: boolean; item?: TicketMeta; error?: string }
  if (!r.ok || !j.item) throw new Error(j.error || '올리지 못했어요')
  await idbPutImage(j.item.id, blob, j.item)
  const list = (await idbGetList(scheduleId)) || []
  await idbPutList(scheduleId, [...list.filter((x) => x.id !== j.item!.id), j.item])
  return j.item
}

export async function removeTicket(id: string, scheduleId: string) {
  try {
    const r = await fetch(`/api/tickets/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' })
    if (!r.ok && r.status !== 404) throw new Error('지우지 못했어요')
  } catch (e) {
    if (navigator.onLine) throw e
    throw new Error('오프라인이라 지금은 지울 수 없어요')
  }
  await idbDeleteImage(id)
  const list = (await idbGetList(scheduleId)) || []
  await idbPutList(scheduleId, list.filter((x) => x.id !== id))
}

export async function prefetchTickets() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return
  try {
    const items = await fetchTicketList()
    for (const it of items) {
      if (await idbGetImage(it.id)) continue
      try {
        const r = await fetch(`/api/tickets/${encodeURIComponent(it.id)}`, { cache: 'no-store', credentials: 'include' })
        if (isValidImage(r)) await idbPutImage(it.id, await r.blob(), it)
      } catch {}
    }
  } catch {}
}

export async function deleteTicketsForScheduleClient(scheduleId: string) {
  const list = (await fetchTicketList(scheduleId)) || []
  for (const it of list) {
    try { await removeTicket(it.id, scheduleId) } catch {}
  }
}
