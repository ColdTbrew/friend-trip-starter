// 공개 번들에 포함됩니다. 닉네임과 공개 장소만 입력하세요.
export const trip = {
  title: '오사카 친구여행',
  subtitle: '맛집과 산책으로 채우는 우리 여행',
  city: '오사카',
  start: '2026-05-01',
  end: '2026-05-04',
  travelers: ['민수', '지훈'] as const satisfies readonly [string, string],
  baseCurrency: 'KRW',
  foreignCurrency: 'JPY',
  defaultRate: 900, // 현지 통화 100단위당 기준 통화
  timezone: 'Asia/Tokyo',
  countryCode: 'jp',
  center: { lat: 34.674, lng: 135.502 },
  airport: { name: '간사이공항', lat: 34.433, lng: 135.237, local: '関西国際空港', reading: 'かんさいこくさいくうこう' },
  hotel: {
    name: '샘플 호텔 난바', nameJa: 'サンプルホテル難波', nameEn: 'Sample Hotel Namba',
    lat: 34.666, lng: 135.501, address: '大阪市中央区難波（サンプル）',
    station: '난바역에서 도보 약 5분', room: '트윈룸 · 2인',
    checkIn: '15:00', checkOut: '11:00',
  },
  flights: [
    { dir: '가는 편', airline: '샘플항공', code: 'DEMO-01', from: '인천', fromT: 'T1', dep: '09:00', to: '간사이', toT: 'T1', arr: '10:50', bag: '기내 가방 1개 (예시)', tone: '#d6337a' },
    { dir: '오는 편', airline: '샘플항공', code: 'DEMO-02', from: '간사이', fromT: 'T1', dep: '17:00', to: '인천', toT: 'T1', arr: '19:00', bag: '기내 가방 1개 (예시)', tone: '#c2410c' },
  ] as const,
}

export const PEOPLE = trip.travelers
export const BASE = trip.baseCurrency
export const FOREIGN = trip.foreignCurrency
if (new Set(PEOPLE).size !== 2 || PEOPLE.some(p => !p.trim() || String(p) === 'both')) {
  throw new Error('서로 다른 닉네임 두 개를 입력하세요. both는 사용할 수 없습니다.')
}
if (BASE === FOREIGN || !(trip.defaultRate > 0)) throw new Error('통화와 기본 환율을 확인하세요.')

const start = Date.parse(trip.start)
const end = Date.parse(trip.end)
if (!(start <= end)) throw new Error('여행 시작일과 종료일을 확인하세요.')
export const DAYS = Array.from({ length: (end - start) / 86400000 + 1 }, (_, index) => {
  const d = new Date(start + index * 86400000)
  return {
    date: d.toISOString().slice(0, 10),
    label: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`,
    dow: '일월화수목금토'[d.getUTCDay()],
  }
})
export const flights = trip.flights.map((flight, i) => {
  const day = i === 0 ? DAYS[0] : DAYS[DAYS.length - 1]
  return { ...flight, date: `${day.label}(${day.dow})`, isoDate: day.date }
})
