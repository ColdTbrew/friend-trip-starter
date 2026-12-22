import { trip } from '@/lib/trip-config'
import * as React from 'react'
import type { Map as MLMap, Marker } from 'maplibre-gl'
import { BedDouble, ExternalLink, Locate, Maximize2, Pencil, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { allCards, bucket, votesOf } from '@/lib/food'
import { useTrip } from '@/lib/store'
import type { Place } from '@/lib/types'
import { uid } from '@/lib/trip'
import { cn } from '@/lib/utils'
import { EditDrawer, Field } from './edit-drawer'
import { OfflineTilesCard } from './offline-tiles'

const STYLE = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' }
const CENTER: [number, number] = [trip.center.lng, trip.center.lat]
const isHotel = (p: Place) => p.id === 'hotel' || /숙소|호텔/.test(p.name)
// 규카츠·계절 행사 핀: 번호 대신 분류 아이콘·색으로 구분
const GYU = '규카츠', EVENT = '계절 행사'
const kindOf = (p: Place): 'gyukatsu' | 'event' | null => (p.tag === GYU ? 'gyukatsu' : p.tag === EVENT ? 'event' : null)
const KIND_ICON = { gyukatsu: '🥩', event: '🌸' } as const
type Filter = 'all' | '건축' | typeof GYU | typeof EVENT
const hasPos = (p: Place) => typeof p.lat === 'number' && typeof p.lng === 'number' && !!p.lat && !!p.lng
const gUrl = (p: Place) =>
  p.url || (hasPos(p) ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' ' + trip.city)}`)
const near = (p: Place) => Math.hypot((p.lat as number) - CENTER[1], ((p.lng as number) - CENTER[0]) * 0.82) < 0.15
function PlaceBits({ p, full }: { p: Place; full?: boolean }) {
  return (
    <>
      <div className={cn('font-semibold leading-snug', !full && 'truncate')}>
        {p.name}
        {p.tag === '건축' ? <span className="ml-1.5 whitespace-nowrap align-middle rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-400">건축</span> : null}
        {kindOf(p) === 'gyukatsu' ? <span className="ml-1.5 whitespace-nowrap align-middle rounded-full bg-orange-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800 dark:text-orange-400">규카츠</span> : null}
        {kindOf(p) === 'event' ? <span className="ml-1.5 whitespace-nowrap align-middle rounded-full bg-blue-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800 dark:text-blue-400">계절 행사</span> : null}
      </div>
      {p.architect ? <div className={cn('text-[12px] text-muted-foreground', !full && 'truncate')}>{p.architect}</div> : null}
      {p.memo ? <div className={cn('text-[13px] text-muted-foreground', full ? 'mt-0.5 whitespace-pre-wrap' : 'truncate')}>{p.memo}</div> : !hasPos(p) && !full ? <div className="text-[13px] text-muted-foreground">지도 핀 없음</div> : null}
    </>
  )
}

function pinEl(label: string, hotel: boolean, kind: 'gyukatsu' | 'event' | null = null) {
  // MapLibre positions the outer element with `transform`, so the animated pin lives inside it.
  const wrap = document.createElement('div')
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'trip-pin'
  el.setAttribute('aria-label', label)
  el.innerHTML = kind
    ? `<span class="trip-pin-body trip-pin-${kind}"><span>${KIND_ICON[kind]}</span></span>`
    : hotel
    ? `<span class="trip-pin-body trip-pin-hotel"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg></span>`
    : `<span class="trip-pin-body"><span>${label}</span></span>`
  wrap.appendChild(el)
  return wrap
}


type FoodPinKind = 'match' | 'one' | 'pending'

function foodPinEl(label: string, kind: FoodPinKind) {
  const wrap = document.createElement('div')
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'trip-pin'
  el.setAttribute('aria-label', label)
  const inner =
    kind === 'match'
      ? `<span class="trip-pin-body trip-pin-match"><span>🔥</span></span>`
      : kind === 'pending'
        ? `<span class="trip-pin-body trip-pin-food-pending"><span>📍</span></span>`
        : `<span class="trip-pin-body trip-pin-food"><span>🍴</span></span>`
  el.innerHTML = inner
  wrap.appendChild(el)
  return wrap
}

function foodKind(r: { id: string; custom?: boolean }, votes: Parameters<typeof bucket>[0]): FoodPinKind | null {
  const b = bucket(votes)
  if (b === 'match') return 'match'
  if (b === 'one') return 'one'
  if (r.custom && b === 'pending') return 'pending'
  return null
}

export function MapTab() {
  const { s, update } = useTrip()
  const places = s.places.data.items
  const [filter, setFilter] = React.useState<Filter>('all')
  const shown = React.useMemo(() => filter === 'all' ? places : places.filter((p) => p.tag === filter), [places, filter])
  const counts = React.useMemo(() => ({ gyu: places.filter((p) => p.tag === GYU).length, event: places.filter((p) => p.tag === EVENT).length }), [places])
  const foodPins = React.useMemo(() => {
    return allCards(s.restaurants.data).flatMap((r) => {
      if (typeof r.lat !== 'number' || typeof r.lng !== 'number' || !r.lat || !r.lng) return []
      const kind = foodKind(r, votesOf(s.restaurants.data, r.id))
      return kind ? [{ r, kind }] : []
    })
  }, [s.restaurants.data])

  const ref = React.useRef<HTMLDivElement>(null)
  const map = React.useRef<MLMap | null>(null)
  const markers = React.useRef<Map<string, Marker>>(new Map())
  const lib = React.useRef<typeof import('maplibre-gl') | null>(null)
  const [ready, setReady] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [sel, setSel] = React.useState<string | null>(null)
  const [edit, setEdit] = React.useState<Place | null>(null)
  const [isNew, setIsNew] = React.useState(false)

  const numbered = React.useMemo(() => {
    let n = 0
    // 규카츠·행사 핀은 번호를 받지 않아 기존 장소 번호가 밀리지 않아요.
    return shown.map((p) => ({ p, num: isHotel(p) ? 0 : kindOf(p) ? -1 : ++n }))
  }, [shown, foodPins])

  // 목록은 기존 장소 → 규카츠 → 계절 행사 순서로 묶어서 보여 줘요.
  const groups = React.useMemo(() => [
    { key: 'base', title: '', rows: numbered.filter(({ p }) => !kindOf(p)) },
    { key: 'gyu', title: '🥩 규카츠', rows: numbered.filter(({ p }) => kindOf(p) === 'gyukatsu') },
    { key: 'event', title: '🌸 계절 행사', rows: numbered.filter(({ p }) => kindOf(p) === 'event') },
  ].filter((g) => g.rows.length), [numbered])

  const fit = React.useCallback((all: boolean) => {
    const m = map.current, L = lib.current
    if (!m || !L) return
    const pts = places.filter(hasPos).filter((p) => all || near(p))
    const foods = foodPins.filter(({ r }) => all || near({ lat: r.lat as number, lng: r.lng as number, id: '', name: '', memo: '', url: '' }))
    if (!pts.length && !foods.length) return
    const b = new L.LngLatBounds()
    pts.forEach((p) => b.extend([p.lng as number, p.lat as number]))
    foods.forEach(({ r }) => b.extend([r.lng as number, r.lat as number]))
    m.fitBounds(b, { padding: { top: 90, bottom: 50, left: 40, right: 60 }, maxZoom: 15, duration: 700 })
  }, [places, foodPins])

  React.useEffect(() => {
    let cancelled = false
    let onTheme: ((e: Event) => void) | null = null
    import('maplibre-gl').then((L) => {
      try {
        const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin + '/assets/'))
        navigator.serviceWorker?.controller?.postMessage({ type: 'precache', urls })
      } catch {}
      if (cancelled || !ref.current) return
      lib.current = L
      const dark = document.documentElement.classList.contains('dark')
      const m = new L.Map({
        container: ref.current, style: dark ? STYLE.dark : STYLE.light, center: CENTER, zoom: 12.5,
        attributionControl: false, cooperativeGestures: false, dragRotate: false, pitchWithRotate: false,
      })
      m.touchZoomRotate.disableRotation()
      m.addControl(new L.NavigationControl({ showCompass: false }), 'top-right')
      m.addControl(new L.AttributionControl({ compact: true }), 'top-right')
      m.on('load', () => {
        ref.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
        setReady(true)
      })
      m.on('error', (e) => { if (String(e?.error?.message || '').includes('style')) setFailed(true) })
      map.current = m
      onTheme = (e: Event) => m.setStyle((e as CustomEvent).detail ? STYLE.dark : STYLE.light)
      window.addEventListener('themechange', onTheme)
    }).catch(() => setFailed(true))
    return () => {
      cancelled = true
      if (onTheme) window.removeEventListener('themechange', onTheme)
      markers.current.forEach((mk) => mk.remove()); markers.current.clear()
      map.current?.remove(); map.current = null
    }
  }, [])

  // sync markers with data
  React.useEffect(() => {
    const m = map.current, L = lib.current
    if (!ready || !m || !L) return
    markers.current.forEach((mk) => mk.remove()); markers.current.clear()
    numbered.forEach(({ p, num }) => {
      if (!hasPos(p)) return
      const kind = kindOf(p)
      const el = pinEl(kind ? p.name : num ? String(num) : '숙소', !num && !kind, kind)
      el.addEventListener('click', (ev) => { ev.stopPropagation(); setSel(p.id) })
      const mk = new L.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng as number, p.lat as number]).addTo(m)
      if (!num) mk.getElement().style.zIndex = '5'
      markers.current.set(p.id, mk)
    })
    foodPins.forEach(({ r, kind }) => {
      const el = foodPinEl(r.nameKo, kind)
      el.addEventListener('click', (ev) => { ev.stopPropagation(); setSel('food:' + r.id) })
      const mk = new L.Marker({ element: el, anchor: 'bottom' }).setLngLat([r.lng as number, r.lat as number]).addTo(m)
      mk.getElement().style.zIndex = kind === 'match' ? '6' : kind === 'pending' ? '3' : '4'
      markers.current.set('food:' + r.id, mk)
    })
  }, [ready, numbered, foodPins])

  React.useEffect(() => { if (ready) fit(false) }, [ready])
  const firstFilter = React.useRef(true)
  React.useEffect(() => {
    if (!ready) return
    if (firstFilter.current) { firstFilter.current = false; return }
    const m = map.current, L = lib.current
    if (!m || !L) return
    if (filter === 'all') { fit(false); return }
    const pts = shown.filter(hasPos)
    if (!pts.length) return
    const b = new L.LngLatBounds()
    pts.forEach((p) => b.extend([p.lng as number, p.lat as number]))
    m.fitBounds(b, { padding: { top: 90, bottom: 60, left: 50, right: 60 }, maxZoom: 16, duration: 700 })
  }, [filter])

  React.useEffect(() => {
    markers.current.forEach((mk, id) => { const e = mk.getElement(); e.classList.toggle('is-active', id === sel); e.style.zIndex = id === sel ? '10' : e.querySelector('.trip-pin-hotel') ? '5' : '' })
    const p = places.find((x) => x.id === sel)
    if (p && hasPos(p) && map.current) map.current.flyTo({ center: [p.lng as number, p.lat as number], zoom: Math.max(map.current.getZoom(), 14.5), duration: 600, offset: [0, -40] })
    const fp = foodPins.find(({ r }) => 'food:' + r.id === sel)
    if (fp && map.current) map.current.flyTo({ center: [fp.r.lng as number, fp.r.lat as number], zoom: Math.max(map.current.getZoom(), 14.5), duration: 600, offset: [0, -40] })
  }, [sel, foodPins])

  const selPlace = numbered.find((x) => x.p.id === sel)
  const selFood = foodPins.find(({ r }) => 'food:' + r.id === sel)
  const openEdit = (p: Place) => { setIsNew(false); setEdit({ ...p }) }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="relative -mx-4 overflow-hidden border-y bg-muted sm:mx-0 sm:rounded-3xl sm:border">
        <div ref={ref} className="h-[58dvh] min-h-[340px] w-full" />
        {!ready && !failed && <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">지도를 불러오는 중…</div>}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">지도를 불러오지 못했어요. 아래 목록의 구글 지도 링크를 써 주세요.</div>}
        <div className="absolute top-3 left-3 flex gap-2">
          <Button size="sm" variant="secondary" className="h-9 rounded-full bg-background/90 shadow-md backdrop-blur" onClick={() => fit(false)}><Locate /> 시내</Button>
          <Button size="sm" variant="secondary" className="h-9 rounded-full bg-background/90 shadow-md backdrop-blur" onClick={() => fit(true)}><Maximize2 /> 공항까지</Button>
        </div>
        {selPlace && (
          <div className="absolute inset-x-3 bottom-3 animate-in fade-in slide-in-from-bottom-4">
            <Card className="gap-0 py-0 shadow-xl">
              <CardContent className="flex items-start gap-3 p-3.5">
                <Num num={selPlace.num} kind={kindOf(selPlace.p)} />
                <div className="min-w-0 flex-1">
                  <PlaceBits p={selPlace.p} full />
                  <div className="mt-2.5 flex gap-2">
                    <Button asChild size="sm" className="h-9 rounded-full"><a href={gUrl(selPlace.p)} target="_blank" rel="noopener">구글 지도 <ExternalLink /></a></Button>
                    <Button size="sm" variant="outline" className="h-9 rounded-full" onClick={() => openEdit(selPlace.p)}><Pencil /> 고치기</Button>
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="-mt-1 -mr-1 size-9 rounded-full" onClick={() => setSel(null)} aria-label="닫기"><X /></Button>
              </CardContent>
            </Card>
          </div>
        )}
        {selFood && (
          <div className="absolute inset-x-3 bottom-3 animate-in fade-in slide-in-from-bottom-4">
            <Card className="gap-0 py-0 shadow-xl">
              <CardContent className="flex items-start gap-3 p-3.5">
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm text-white', selFood.kind === 'match' ? 'bg-amber-500' : selFood.kind === 'pending' ? 'bg-stone-600' : 'bg-orange-600')}>{selFood.kind === 'match' ? '🔥' : selFood.kind === 'pending' ? '📍' : '🍴'}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug">{selFood.r.nameKo}</div>
                  <div className="text-[13px] text-muted-foreground">{selFood.kind === 'match' ? '둘 다 콜' : selFood.kind === 'pending' ? '추가한 후보' : '한 명이 수락'} · {selFood.r.area} · {selFood.r.category}</div>
                  <div className="mt-2.5 flex gap-2">
                    {selFood.r.googleMapsUrl ? <Button asChild size="sm" className="h-9 rounded-full"><a href={selFood.r.googleMapsUrl} target="_blank" rel="noopener">구글 지도 <ExternalLink /></a></Button> : null}
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="-mt-1 -mr-1 size-9 rounded-full" onClick={() => setSel(null)} aria-label="닫기"><X /></Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <OfflineTilesCard />

      {counts.gyu + counts.event > 0 && (
        <p className="px-1 text-[13px] text-muted-foreground">규카츠는 주황 🥩 핀, 계절 행사는 파란 🌸 핀이에요. 아래 「규카츠」「계절 행사」 버튼으로 골라 볼 수 있어요.</p>
      )}
      {foodPins.length > 0 && (
        <p className="px-1 text-[13px] text-muted-foreground">맛집에서 수락한 집은 주황 🍴 핀, 둘 다 콜한 집은 🔥 핀, 직접 추가한 후보는 회색 📍 핀으로 보여요.</p>
      )}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[15px] font-bold">장소 {shown.length}곳{filter !== 'all' ? ` · ${filter}` : ''}</h2>
        <Button variant="ghost" size="sm" className="h-9 shrink-0" onClick={() => { setIsNew(true); setEdit({ id: uid(), name: '', memo: '', lat: '', lng: '', url: '', tag: '', architect: '' }) }}><Plus /> 장소 추가</Button>
      </div>
      <div className="-mt-2 flex flex-wrap items-center gap-1.5 px-1">
        {([['all', '전체'], ['건축', '건축'], [GYU, `🥩 규카츠${counts.gyu ? ` ${counts.gyu}` : ''}`], [EVENT, `🌸 계절 행사${counts.event ? ` ${counts.event}` : ''}`]] as [Filter, string][]).map(([k, label]) => (
          <Button key={k} size="sm" variant={filter === k ? 'default' : 'outline'} className="h-9 rounded-full" onClick={() => { setFilter(k); setSel(null) }}>{label}</Button>
        ))}
      </div>
      {groups.map((g) => (
      <div key={g.key} className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {g.title ? <h3 className="px-1 pt-1 text-[14px] font-bold">{g.title} <span className="font-medium text-muted-foreground">{g.rows.length}곳</span></h3> : null}
        {g.rows.map(({ p, num }) => (
          <div key={p.id} className={cn('flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-xs transition', sel === p.id && 'border-primary/50 ring-2 ring-primary/15')}>
            <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => { setSel(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
              <Num num={num} kind={kindOf(p)} />
              <div className="min-w-0">
                <PlaceBits p={p} />
              </div>
            </button>
            <Button size="icon" variant="ghost" className="size-10 rounded-full" onClick={() => openEdit(p)} aria-label="고치기"><Pencil className="size-4" /></Button>
            <Button asChild size="icon" variant="secondary" className="size-10 rounded-full"><a href={gUrl(p)} target="_blank" rel="noopener" aria-label="구글 지도"><ExternalLink className="size-4" /></a></Button>
          </div>
        ))}
      </div>
      ))}
      <p className="px-1 text-xs text-muted-foreground">지도 © OpenFreeMap · OpenMapTiles · OpenStreetMap 기여자.</p>

      <EditDrawer
        open={!!edit} onOpenChange={(o) => !o && setEdit(null)} section="places"
        title={isNew ? '장소 추가' : '장소 고치기'}
        description="위도·경도를 넣으면 지도에 핀이 찍혀요. 비워 두면 목록과 구글 지도 링크로만 보여요."
        onSave={() => {
          if (!edit) return
          if (!edit.name.trim()) { alert('이름을 넣어 주세요'); return false }
          const num = (v: unknown) => (v === '' || v == null || isNaN(Number(v)) ? '' : Number(v))
          const p: Place = { ...edit, name: edit.name.trim(), lat: num(edit.lat), lng: num(edit.lng) }
          update('places', (d) => { const i = d.items.findIndex((x) => x.id === p.id); if (i >= 0) d.items[i] = p; else d.items.push(p) })
        }}
        onDelete={isNew ? undefined : () => edit && update('places', (d) => { d.items = d.items.filter((x) => x.id !== edit.id) })}
      >
        {edit && (
          <>
            <Field label="이름"><Input className="h-12 text-base" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="분류 (선택)">
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setEdit({ ...edit, tag: '' })} className={cn('h-10 rounded-full border px-3.5 text-sm font-medium', !edit.tag ? 'border-primary bg-primary text-primary-foreground' : 'bg-card')}>없음</button>
                <button type="button" onClick={() => setEdit({ ...edit, tag: '건축' })} className={cn('h-10 rounded-full border px-3.5 text-sm font-medium', edit.tag === '건축' ? 'border-primary bg-primary text-primary-foreground' : 'bg-card')}>건축</button>
                <button type="button" onClick={() => setEdit({ ...edit, tag: GYU })} className={cn('h-10 rounded-full border px-3.5 text-sm font-medium', edit.tag === GYU ? 'border-primary bg-primary text-primary-foreground' : 'bg-card')}>규카츠</button>
                <button type="button" onClick={() => setEdit({ ...edit, tag: EVENT })} className={cn('h-10 rounded-full border px-3.5 text-sm font-medium', edit.tag === EVENT ? 'border-primary bg-primary text-primary-foreground' : 'bg-card')}>계절 행사</button>
              </div>
            </Field>
            {edit.tag === '건축' ? <Field label="건축가"><Input className="h-12 text-base" value={edit.architect || ''} placeholder="예: 안도 다다오" onChange={(e) => setEdit({ ...edit, architect: e.target.value })} /></Field> : null}
            <Field label="메모"><Input className="h-12 text-base" value={edit.memo} onChange={(e) => setEdit({ ...edit, memo: e.target.value })} /></Field>
            <Field label="구글 지도 링크 (선택)" hint="구글 지도에서 '공유'를 눌러 복사한 링크를 붙여 넣어도 돼요.">
              <Input className="h-12 text-base" value={edit.url} placeholder="https://maps.app.goo.gl/..." onChange={(e) => setEdit({ ...edit, url: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="위도 (선택)"><Input className="h-12 text-base" inputMode="decimal" value={String(edit.lat)} onChange={(e) => setEdit({ ...edit, lat: e.target.value as any })} /></Field>
              <Field label="경도 (선택)"><Input className="h-12 text-base" inputMode="decimal" value={String(edit.lng)} onChange={(e) => setEdit({ ...edit, lng: e.target.value as any })} /></Field>
            </div>
          </>
        )}
      </EditDrawer>
    </div>
  )
}

function Num({ num, kind }: { num: number; kind?: 'gyukatsu' | 'event' | null }) {
  return kind ? (
    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-[15px] text-white shadow-sm', kind === 'gyukatsu' ? 'bg-orange-700' : 'bg-blue-600')}>{KIND_ICON[kind]}</span>
  ) : num ? (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-sm">{num}</span>
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stay text-white shadow-sm"><BedDouble className="size-4" /></span>
  )
}
