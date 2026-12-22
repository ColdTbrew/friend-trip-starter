import { flights, trip } from './trip-config'

export const HOTEL_JA = { ...trip.hotel, name: trip.hotel.nameJa }
export const AIRPORT_CARDS = flights.map((f, i) => {
  const terminal = i === 0 ? f.toT : f.fromT
  return {
    id: 'airport-' + i,
    ko: `${f.dir} · ${trip.airport.name} ${terminal}`,
    ja: `${trip.airport.local} ${terminal}`,
    reading: trip.airport.reading,
    detail: `${f.airline} ${f.code} · ${f.date} ${f.from} ${f.dep} → ${f.to} ${f.arr}`,
  }
})
