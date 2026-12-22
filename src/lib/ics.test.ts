import { trip } from './trip-config'
import { alarmMinutes, buildIcs, sanitizeText, zonesFor } from './ics.ts'
import type { ScheduleItem } from './types.ts'

const item = (p: Partial<ScheduleItem> & Pick<ScheduleItem, 'id' | 'title'>): ScheduleItem => ({
  date: '2026-05-01', start: '', end: '', cat: '기타', place: '', memo: '', ...p,
})

const bus = item({ id: 's1', title: '공항버스 탑승', cat: '이동', place: '서울역 → 인천공항 T1', start: '06:00', end: '07:00' })
const flightOut = item({ id: 's3', title: '샘플항공 가는 편', cat: '항공', place: '인천 T1 → 간사이 T2', start: '09:00', end: '10:50' })
const flightHome = item({ id: 's15', title: '샘플항공 오는 편', cat: '항공', place: '간사이 T1 → 인천 T1', date: '2026-05-04', start: '17:00', end: '19:00' })
const checkin = item({ id: 's7', title: '숙소 체크인', cat: '숙소', place: '샘플 호텔 난바', start: '16:00' })
const free = item({ id: 's8', title: '자유 일정', cat: '관광·식사', place: '도톤보리', date: '2026-05-02' })
const secret = item({ id: 'sx', title: '테스트', memo: '예약번호 TEST-BOOKING  conf PNR TEST-REFERENCE', place: '난바', start: '12:00' })

const assert = (c: unknown, msg: string) => { if (!c) throw new Error(msg) }

assert(zonesFor(bus).start === 'Asia/Seoul' && zonesFor(bus).end === 'Asia/Seoul', 'bus seoul')
assert(zonesFor(flightOut).start === 'Asia/Seoul' && zonesFor(flightOut).end === trip.timezone, 'out flight tz')
assert(zonesFor(flightHome).start === trip.timezone && zonesFor(flightHome).end === 'Asia/Seoul', 'home flight tz')
assert(zonesFor(checkin).start === trip.timezone, 'hotel tokyo')
assert(alarmMinutes(bus) === 60, 'bus 60')
assert(alarmMinutes(flightOut) === 60, 'flight 60')
assert(alarmMinutes(checkin) === 30, 'checkin 30')
assert(alarmMinutes(free) === null, 'all-day no alarm')
assert(!sanitizeText(secret.memo).includes('TEST-BOOKING'), 'strip booking no')
assert(!sanitizeText(secret.memo).includes('TEST-REFERENCE'), 'strip pnr')

const ics = buildIcs([bus, flightOut, flightHome, checkin, free, secret], new Date('2026-04-01T09:00:00Z'))
assert(ics.includes('BEGIN:VCALENDAR') && ics.includes('END:VCALENDAR'), 'wrap')
assert(ics.includes('DTSTART;TZID=Asia/Seoul:20260501T060000'), 'bus start')
assert(ics.includes('DTEND;TZID=Asia/Seoul:20260501T070000'), 'bus end')
assert(ics.includes('DTSTART;TZID=Asia/Seoul:20260501T090000'), 'outbound start')
assert(ics.includes(`DTEND;TZID=${trip.timezone}:20260501T105000`), 'outbound end')
assert(ics.includes(`DTSTART;TZID=${trip.timezone}:20260504T170000`), 'return start')
assert(ics.includes('DTEND;TZID=Asia/Seoul:20260504T190000'), 'return end')
assert(ics.includes('TRIGGER:-PT60M') && ics.includes('TRIGGER:-PT30M'), 'alarms')
assert(ics.includes('VALUE=DATE:20260502'), 'all day')
assert(!ics.includes('TEST-BOOKING') && !ics.includes('TEST-REFERENCE'), 'ics no secrets')
assert(!ics.includes('\n') || ics.includes('\r\n'), 'crlf')
assert(ics.split('\r\n').every((ln) => new TextEncoder().encode(ln).length <= 75), 'fold')
console.log('ics tests ok, bytes', ics.length)
