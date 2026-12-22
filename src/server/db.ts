import { env } from 'cloudflare:workers'
import { seed } from './seed'
import { SECTIONS, type AllSections, type SectionName } from '@/lib/types'

// Same storage contract as v1: one D1 row per section + last 200 versions per section in `history`.
const db = () => env.DB

export function isSection(n: string): n is SectionName {
  return (SECTIONS as readonly string[]).includes(n)
}

async function ensureSeed() {
  await db().batch(
    SECTIONS.map((n) =>
      db().prepare('INSERT OR IGNORE INTO sections (name, data, updated_at) VALUES (?, ?, ?)').bind(n, JSON.stringify(seed[n]), 1),
    ),
  )
}

export async function readAll(): Promise<AllSections> {
  const q = () => db().prepare('SELECT name, data, updated_at FROM sections').all<{ name: string; data: string; updated_at: number }>()
  let { results } = await q()
  if (results.length < SECTIONS.length) {
    await ensureSeed()
    ;({ results } = await q())
  }
  const out: Record<string, unknown> = {}
  for (const r of results) out[r.name] = { data: JSON.parse(r.data), updatedAt: r.updated_at }
  for (const n of SECTIONS) {
    if (!out[n]) {
      await ensureSeed()
      const row = await db().prepare('SELECT name, data, updated_at FROM sections WHERE name = ?').bind(n).first<{ name: string; data: string; updated_at: number }>()
      if (row) out[n] = { data: JSON.parse(row.data), updatedAt: row.updated_at }
    }
  }
  return out as AllSections
}

export async function writeSection(name: SectionName, data: unknown, base?: number) {
  const prev = await db().prepare('SELECT updated_at FROM sections WHERE name = ?').bind(name).first<{ updated_at: number }>()
  const prevTs = prev ? prev.updated_at : 0
  const now = Math.max(Date.now(), prevTs + 1)
  const body = JSON.stringify(data)
  await db().batch([
    db().prepare('INSERT INTO sections (name, data, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(name) DO UPDATE SET data = ?2, updated_at = ?3').bind(name, body, now),
    db().prepare('INSERT INTO history (name, data, updated_at) VALUES (?, ?, ?)').bind(name, body, now),
    db().prepare('DELETE FROM history WHERE name = ?1 AND id NOT IN (SELECT id FROM history WHERE name = ?1 ORDER BY id DESC LIMIT 200)').bind(name),
  ])
  return { updatedAt: now, overwrote: typeof base === 'number' && base > 1 && prevTs > base }
}

export async function listHistory(name: SectionName) {
  const { results } = await db()
    .prepare('SELECT id, updated_at, length(data) AS bytes FROM history WHERE name = ? ORDER BY id DESC LIMIT 50')
    .bind(name)
    .all()
  return results
}

const MAX_BODY = 256 * 1024
export async function readJson(request: Request): Promise<any> {
  const len = Number(request.headers.get('content-length') || 0)
  if (len > MAX_BODY) throw new Response('too large', { status: 413 })
  const text = await request.text()
  if (text.length > MAX_BODY) throw new Response('too large', { status: 413 })
  return JSON.parse(text)
}

export const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
