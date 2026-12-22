import { trip } from './trip-config'
import type { ScheduleItem } from './types'

export type Tz = string

const SEOUL_RE = /인천|김포|한국|ICN\b|Incheon|서울|경기/i
const DESTINATION_RE = /간사이|오사카|난바|난카이|숙소|호텔|우메다|도톤|신사이|닛폰|일본|KIX\b|관서|OCAT|신이마미야|츠텐|오사카성|구로몬|Tempozan|USJ|유니버설/i
const SECRET_RE = /예약번호\s*[:\s]?\S+|확인번호\s*[:\s]?\S+|\bPNR\b\s*[:\s]?\S+|여권번호\s*[:\s]?\S+|passport\s*(no|number|#)\s*[:\s]?\S+|confirmation\s*(code|no|number)\s*[:\s]?\S+|booking\s*(ref|code|pin|number)\s*[:\s]?\S+/gi

export function zoneOf(text: string): Tz | null {
  const s = SEOUL_RE.test(text)
  const o = DESTINATION_RE.test(text) || text.includes(trip.city) || text.includes(trip.flights[0].to)
  if (s && !o) return 'Asia/Seoul'
  if (o && !s) return trip.timezone
  return null
}

export function zonesFor(item: ScheduleItem): { start: Tz; end: Tz } {
  const parts = item.place.split(/\s*→\s*/)
  if (parts.length === 2) {
    return {
      start: zoneOf(parts[0]) || zoneOf(item.title) || trip.timezone,
      end: zoneOf(parts[1]) || zoneOf(parts[0]) || trip.timezone,
    }
  }
  const z = zoneOf(item.place) || zoneOf(item.title) || trip.timezone
  return { start: z, end: z }
}

export function sanitizeText(s: string): string {
  return s.replace(SECRET_RE, '').replace(/[ \t]{2,}/g, ' ').trim()
}

export function alarmMinutes(item: ScheduleItem): number | null {
  if (!item.start) return null
  const t = `${item.title} ${item.place}`
  if (/공항버스/.test(t) || (item.cat === '이동' && item.start < '06:00')) return 60
  if (item.cat === '항공') return 60
  if (/체크인|체크아웃|출국|수속|공항으로 이동|짐 맡기/.test(t)) return 30
  return null
}

function pad(n: number) { return String(n).padStart(2, '0') }

function icsDate(d: string) { return d.replace(/-/g, '') }

function icsStamp(date: string, hm: string): string {
  const [h, m] = hm.split(':').map(Number)
  return `${icsDate(date)}T${pad(h)}${pad(m)}00`
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

function addHour(date: string, hm: string): { date: string; hm: string } {
  const [h, m] = hm.split(':').map(Number)
  const d = new Date(`${date}T${pad(h)}:${pad(m)}:00Z`)
  d.setUTCHours(d.getUTCHours() + 1)
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  }
}

function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function fold(line: string): string {
  const u = new TextEncoder()
  if (u.encode(line).length <= 75) return line
  let out = ''
  let buf = ''
  for (const ch of line) {
    const next = buf + ch
    if (u.encode(next).length > (out ? 74 : 75)) {
      out += (out ? '\r\n ' : '') + buf
      buf = ch
    } else buf = next
  }
  return out + (out ? '\r\n ' : '') + buf
}

function vtimezone(tzid: Tz, name: string): string {
  return [
    'BEGIN:VTIMEZONE',
    `TZID:${tzid}`,
    `X-LIC-LOCATION:${tzid}`,
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    `TZNAME:${name}`,
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ].join('\r\n')
}

function eventLines(item: ScheduleItem, now: Date): string[] {
  const title = sanitizeText(item.title) || '일정'
  const place = sanitizeText(item.place)
  const memo = sanitizeText(item.memo)
  const desc = [place, memo].filter(Boolean).join('\n')
  const uid = `${item.id}@friend-trip`
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `SUMMARY:${escapeText(title)}`,
  ]
  if (place) lines.push(`LOCATION:${escapeText(place)}`)
  if (desc) lines.push(`DESCRIPTION:${escapeText(desc)}`)

  if (!item.start) {
    lines.push(`DTSTART;VALUE=DATE:${icsDate(item.date)}`)
    lines.push(`DTEND;VALUE=DATE:${icsDate(addDays(item.date, 1))}`)
  } else {
    const z = zonesFor(item)
    const end = item.end
      ? { date: item.date, hm: item.end, tz: z.end }
      : { ...addHour(item.date, item.start), tz: z.end }
    // Overnight flight would already set end date if we crossed; addHour handles 23:00+1h.
    let endDate = end.date
    if (item.end && item.end < item.start && z.start === z.end) endDate = addDays(item.date, 1)
    lines.push(`DTSTART;TZID=${z.start}:${icsStamp(item.date, item.start)}`)
    lines.push(`DTEND;TZID=${end.tz}:${icsStamp(endDate, end.hm)}`)
    const alarm = alarmMinutes(item)
    if (alarm) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:${escapeText(title)}`)
      lines.push(`TRIGGER:-PT${alarm}M`)
      lines.push('END:VALARM')
    }
  }
  lines.push('END:VEVENT')
  return lines
}

export function buildIcs(items: ScheduleItem[], now = new Date()): string {
  const body = [
    'BEGIN:VCALENDAR',
    'PRODID:-//friend-trip//ko',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + escapeText(trip.title),
    'X-WR-TIMEZONE:' + trip.timezone,
    vtimezone('Asia/Seoul', 'KST'),
    ...(trip.timezone === 'Asia/Tokyo' ? [vtimezone('Asia/Tokyo', 'JST')] : []),
    ...items.flatMap((it) => eventLines(it, now)),
    'END:VCALENDAR',
    '',
  ]
  return body.map(fold).join('\r\n')
}

export const ICS_FILENAME = 'friend-trip.ics'
