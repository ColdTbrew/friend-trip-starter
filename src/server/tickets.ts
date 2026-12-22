import { env } from 'cloudflare:workers'

const db = () => env.DB

export const MAX_TICKET_BYTES = 350 * 1024
export const MAX_TICKETS_PER_ITEM = 8
export const MAX_TICKETS_TOTAL = 40
const LABEL_MAX = 60
const SCHEDULE_ID = /^[a-zA-Z0-9_-]{1,40}$/
const OK_MIME = new Set(['image/jpeg', 'image/jpg', 'image/webp', 'image/png'])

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

export function validScheduleId(id: string) {
  return SCHEDULE_ID.test(id)
}

export function cleanLabel(raw: string) {
  return raw.replace(/\s+/g, ' ').trim().slice(0, LABEL_MAX)
}

export function sniffImage(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  return null
}

function toB64(bytes: Uint8Array) {
  let s = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(s)
}

function fromB64(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export async function listTickets(scheduleId?: string): Promise<TicketMeta[]> {
  const sql = scheduleId
    ? 'SELECT id, schedule_id, label, mime, width, height, size, created_at FROM tickets WHERE schedule_id = ? ORDER BY created_at, id'
    : 'SELECT id, schedule_id, label, mime, width, height, size, created_at FROM tickets ORDER BY created_at, id'
  const { results } = scheduleId
    ? await db().prepare(sql).bind(scheduleId).all<TicketMeta>()
    : await db().prepare(sql).all<TicketMeta>()
  return results || []
}

export async function getTicket(id: string): Promise<(TicketMeta & { bytes: Uint8Array }) | null> {
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id)) return null
  const row = await db().prepare(
    'SELECT id, schedule_id, label, mime, width, height, size, created_at, image_b64 FROM tickets WHERE id = ?',
  ).bind(id).first<TicketMeta & { image_b64: string }>()
  if (!row) return null
  return { ...row, bytes: fromB64(row.image_b64) }
}

export async function addTicket(input: {
  scheduleId: string
  label: string
  declaredMime: string
  bytes: Uint8Array
  width?: number
  height?: number
}): Promise<TicketMeta | { error: string; status: number }> {
  if (!validScheduleId(input.scheduleId)) return { error: '일정 번호가 이상해요', status: 400 }
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > MAX_TICKET_BYTES) return { error: '사진이 너무 커요', status: 413 }
  const mime = sniffImage(input.bytes)
  if (!mime) return { error: '이미지만 넣을 수 있어요', status: 400 }
  if (input.declaredMime && !OK_MIME.has(input.declaredMime) && input.declaredMime !== mime) {
    // still accept if magic bytes are a real image
  }
  const forItem = await db().prepare('SELECT COUNT(*) AS n FROM tickets WHERE schedule_id = ?').bind(input.scheduleId).first<{ n: number }>()
  if ((forItem?.n || 0) >= MAX_TICKETS_PER_ITEM) return { error: '이 일정에는 사진을 더 넣을 수 없어요', status: 400 }
  const total = await db().prepare('SELECT COUNT(*) AS n FROM tickets').first<{ n: number }>()
  if ((total?.n || 0) >= MAX_TICKETS_TOTAL) return { error: '사진을 더 넣을 수 없어요', status: 400 }
  const id = (globalThis.crypto?.randomUUID?.() ?? String(Date.now())).replace(/-/g, '').slice(0, 16)
  const now = Date.now()
  const label = cleanLabel(input.label)
  const width = Number.isFinite(input.width) ? Math.round(input.width!) : null
  const height = Number.isFinite(input.height) ? Math.round(input.height!) : null
  await db().prepare(
    'INSERT INTO tickets (id, schedule_id, label, mime, image_b64, width, height, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(id, input.scheduleId, label, mime, toB64(input.bytes), width, height, input.bytes.byteLength, now).run()
  return { id, schedule_id: input.scheduleId, label, mime, width, height, size: input.bytes.byteLength, created_at: now }
}

export async function deleteTicket(id: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id)) return false
  const r = await db().prepare('DELETE FROM tickets WHERE id = ?').bind(id).run()
  return (r.meta?.changes || 0) > 0
}

export async function deleteTicketsForSchedule(scheduleId: string): Promise<void> {
  if (!validScheduleId(scheduleId)) return
  await db().prepare('DELETE FROM tickets WHERE schedule_id = ?').bind(scheduleId).run()
}

export const ticketHeaders = (mime: string) => ({
  'content-type': mime,
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
})
