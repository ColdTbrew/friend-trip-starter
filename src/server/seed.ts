import raw from '@/data/seed.json'
import { BASE, DAYS, flights, FOREIGN, PEOPLE, trip } from '@/lib/trip-config'
import type { SectionData, ScheduleItem, Place } from '@/lib/types'

type ScheduleSeed = { id: string; day: number; flight?: number; hotel?: string } &
  Partial<Omit<ScheduleItem, 'date'>>
type ExpenseSeed = {
  id: string; item: string; day?: number; amount: number
  currency?: string; payer: number; split: number | string
}
type PlaceSeed = Omit<Place, 'url'> & { url?: string }
const schedule: ScheduleSeed[] = raw.schedule.items
const expenses: ExpenseSeed[] = raw.expenses.items
const places: PlaceSeed[] = raw.places.items

// Resolve positions only when creating new sections. Existing D1 edits stay intact.
function traveler(index: number | string) {
  const person = PEOPLE[Number(index)]
  if (!person) throw new Error('seed.json의 여행자 번호는 0 또는 1이어야 합니다.')
  return person
}

export const seed: SectionData = {
  ...raw,
  schedule: {
    items: schedule.flatMap<ScheduleItem>(row => {
      if (row.flight !== undefined) {
        const f = flights[row.flight]
        if (!f) throw new Error('seed.json의 flight는 0 또는 1이어야 합니다.')
        return [{
          id: row.id, date: f.isoDate, start: f.dep, end: f.arr,
          title: f.airline + ' ' + f.code, cat: '항공',
          place: `${f.from} ${f.fromT} → ${f.to} ${f.toT}`, memo: f.bag,
        }]
      }
      const day = row.hotel === 'checkOut' ? DAYS.at(-1) : DAYS[row.day - 1]
      if (!day) return []
      const start = row.hotel === 'checkIn' || row.hotel === 'checkOut' ? trip.hotel[row.hotel] : row.start
      return [{
        id: row.id, date: day.date, start: start ?? '', end: row.end ?? '',
        title: row.title ?? '', cat: row.cat ?? '기타',
        place: row.hotel ? trip.hotel.name : row.place ?? '', memo: row.memo ?? '',
      }]
    }),
  },
  places: {
    items: [
      { id: 'hotel', name: trip.hotel.name, lat: trip.hotel.lat, lng: trip.hotel.lng, memo: trip.hotel.station, url: '' },
      { id: 'airport', name: trip.airport.name, lat: trip.airport.lat, lng: trip.airport.lng, memo: '공항', url: '' },
      ...places.map(p => ({ url: '', ...p })),
    ],
  },
  expenses: {
    rate: String(trip.defaultRate),
    items: expenses.filter(e => !e.day || DAYS[e.day - 1]).map(e => ({
      id: e.id, item: e.day ? DAYS[e.day - 1].label + ' ' + e.item : e.item,
      amount: e.amount, currency: e.currency === 'base' ? BASE : FOREIGN, rate: '',
      payer: traveler(e.payer), split: e.split === 'both' ? 'both' : traveler(e.split),
    })),
  },
  packing: {
    items: PEOPLE.flatMap((person, i) => raw.packing.items.map((text, j) => ({ id: `pack-${i}-${j}`, person, text, done: false }))),
  },
}
