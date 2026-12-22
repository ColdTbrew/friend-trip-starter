import { trip } from '@/lib/trip-config'
import * as React from 'react'
import { Loader2, Link2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EditDrawer, Field } from './edit-drawer'
import { CATALOG } from '@/lib/food'
import { useTrip } from '@/lib/store'
import type { CustomRestaurant } from '@/lib/types'
import { uid } from '@/lib/trip'
import { cn } from '@/lib/utils'

type Hit = {
  name: string
  nameJa?: string
  address: string
  area: string
  category: string
  lat: number
  lng: number
  distanceM: number
  distanceLabel: string
  googleMapsUrl: string
}

type Form = {
  nameKo: string
  nameJa: string
  area: string
  category: string
  address: string
  googleMapsUrl: string
  memo: string
  lat: number | ''
  lng: number | ''
  googleRating: string
}

const empty = (): Form => ({
  nameKo: '', nameJa: '', area: '', category: '', address: '', googleMapsUrl: '', memo: '', lat: '', lng: '', googleRating: '',
})

function fromHit(h: Hit, keepUrl?: string): Form {
  const ja = h.nameJa && h.nameJa !== h.name ? h.nameJa : /[\u3040-\u30ff\u4e00-\u9faf]/.test(h.name) ? h.name : ''
  const ko = /[\uac00-\ud7a3]/.test(h.name) ? h.name : h.name
  return {
    nameKo: ko,
    nameJa: ja,
    area: h.area || '',
    category: h.category || '',
    address: h.address || '',
    googleMapsUrl: keepUrl || h.googleMapsUrl || '',
    memo: '',
    lat: Number.isFinite(h.lat) ? h.lat : '',
    lng: Number.isFinite(h.lng) ? h.lng : '',
    googleRating: '',
  }
}

function alreadyIn(name: string, custom: { nameKo: string; nameJa?: string }[]) {
  const n = name.replace(/\s+/g, '')
  if (!n) return ''
  const hit = [...CATALOG, ...custom.map((c) => ({ nameKo: c.nameKo, nameJa: c.nameJa || '' }))].find((r) => {
    const a = r.nameKo.replace(/\s+/g, '')
    const b = (r.nameJa || '').replace(/\s+/g, '')
    return (a && (a === n || n.includes(a) || a.includes(n))) || (b && (b === n || n.includes(b) || b.includes(n)))
  })
  return hit?.nameKo || ''
}

export function AddFoodDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { s, update } = useTrip()
  const [form, setForm] = React.useState<Form>(empty)
  const [paste, setPaste] = React.useState('')
  const [query, setQuery] = React.useState('')
  const [hits, setHits] = React.useState<Hit[]>([])
  const [resolving, setResolving] = React.useState(false)
  const [searching, setSearching] = React.useState(false)
  const [hint, setHint] = React.useState('')
  const [dup, setDup] = React.useState('')

  React.useEffect(() => {
    if (!open) {
      setForm(empty()); setPaste(''); setQuery(''); setHits([]); setHint(''); setDup('')
    }
  }, [open])

  const apply = (h: Hit, keepUrl?: string, warning?: string) => {
    setForm(fromHit(h, keepUrl))
    setDup(alreadyIn(h.name, s.restaurants.data.custom ?? []))
    setHint(warning || (Number.isFinite(h.lat) ? `${h.distanceLabel || ''} 위치를 채웠어요.` : ''))
  }

  const saveForm = (src: Form) => {
    if (!src.nameKo.trim()) { toast.error('이름을 넣어 주세요'); return false }
    const ratingRaw = src.googleRating.trim()
    const rating = ratingRaw ? Number(ratingRaw) : ''
    if (ratingRaw && (!Number.isFinite(rating) || (rating as number) < 0 || (rating as number) > 5)) {
      toast.error('평점은 0에서 5 사이 숫자로 넣어 주세요')
      return false
    }
    const row: CustomRestaurant = {
      id: 'c-' + uid(),
      nameKo: src.nameKo.trim(),
      nameJa: src.nameJa.trim(),
      area: src.area.trim(),
      category: src.category.trim(),
      address: src.address.trim(),
      googleMapsUrl: src.googleMapsUrl.trim(),
      memo: src.memo.trim(),
      lat: src.lat === '' ? '' : src.lat,
      lng: src.lng === '' ? '' : src.lng,
      googleRating: rating === '' ? '' : rating,
    }
    update('restaurants', (d) => {
      d.custom = d.custom ?? []
      d.items = d.items ?? []
      d.custom.push(row)
    })
    toast.success('후보에 넣었어요. 카드에서 수락할지 고르면 돼요.')
    return true
  }

  const resolve = async () => {
    if (!paste.trim()) { toast.error('링크나 공유 문구를 붙여 넣어 주세요'); return }
    setResolving(true); setHint('')
    try {
      const r = await fetch('/api/places', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: paste }),
      })
      const j = (await r.json()) as { error?: string; place?: Hit; warning?: string; rawUrl?: string }
      if (!r.ok) { toast.error(j.error || '링크를 읽지 못했어요'); return }
      if (j.place) apply(j.place, j.place.googleMapsUrl || j.rawUrl, j.warning)
      else setHint(j.warning || '장소 정보를 못 찾았어요.')
    } catch {
      toast.error('링크를 읽지 못했어요')
    } finally {
      setResolving(false)
    }
  }

  const search = async (q = query) => {
    const text = q.trim()
    if (text.length < 2) { toast.error('두 글자 이상 입력해 주세요'); return }
    setSearching(true)
    try {
      const r = await fetch(`/api/places?q=${encodeURIComponent(text)}`)
      const j = (await r.json()) as { error?: string; items?: Hit[] }
      if (!r.ok) { toast.error(j.error || '검색에 실패했어요'); setHits([]); return }
      setHits(j.items || [])
      if (!(j.items || []).length) setHint(trip.city + ' 근처에서 못 찾았어요. 일본어 이름이나 주소를 같이 넣어 보면 더 잘 나와요.')
    } catch {
      toast.error('검색에 실패했어요')
    } finally {
      setSearching(false)
    }
  }

  const addHit = (h: Hit) => {
    const existing = alreadyIn(h.name, s.restaurants.data.custom ?? [])
    if (existing) {
      apply(h)
      toast.message(`이미 목록에 있어요: ${existing}. 그래도 넣으려면 아래에서 저장하세요.`)
      return
    }
    if (saveForm(fromHit(h))) onOpenChange(false)
  }

  return (
    <EditDrawer
      open={open}
      onOpenChange={onOpenChange}
      section="restaurants"
      title="맛집 후보 추가"
      description={trip.city + ' 근처에서 이름으로 찾거나 구글 지도 링크로 후보를 추가하세요.'}
      onSave={() => saveForm(form)}
    >
      <div className="grid gap-2">
        <div className="text-[13px] font-medium text-muted-foreground">구글 지도 링크</div>
        <textarea
          className="min-h-24 w-full rounded-xl border bg-background px-3 py-2.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="maps.app.goo.gl 링크, 또는 이름과 링크가 있는 공유 문구를 붙여 넣으세요"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
        />
        <Button type="button" variant="secondary" className="h-11 rounded-full" disabled={resolving} onClick={resolve}>
          {resolving ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
          {resolving ? '링크 읽는 중…' : '링크에서 가져오기'}
        </Button>
      </div>

      <div className="grid gap-2">
        <div className="text-[13px] font-medium text-muted-foreground">이름으로 검색</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void search() }}>
          <Input className="h-11 text-base" value={query} placeholder="이치란 도톤보리, 一蘭…"
            onChange={(e) => setQuery(e.target.value)} enterKeyHint="search" />
          <Button type="submit" variant="secondary" className="h-11 shrink-0 rounded-full px-4" disabled={searching}>
            {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            검색
          </Button>
        </form>
        {hits.length > 0 && (
          <ul className="grid max-h-56 gap-1.5 overflow-y-auto">
            {hits.map((h, i) => (
              <li key={`${h.lat},${h.lng},${i}`}>
                <button type="button"
                  className="flex w-full items-start gap-3 rounded-2xl border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
                  onClick={() => addHit(h)}>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug">{h.name}</div>
                    {h.address ? <div className="mt-0.5 text-[12px] text-muted-foreground">{h.address}</div> : null}
                    <div className="mt-0.5 text-[12px] text-muted-foreground">
                      {[h.area, h.category, h.distanceLabel].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <span className="mt-1 shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white">추가</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {dup ? <p className="text-xs text-amber-700 dark:text-amber-400">이미 후보에 있는 집일 수 있어요: {dup}</p> : null}

      <div className="grid gap-3 border-t pt-3">
        <div className="text-[13px] font-medium text-muted-foreground">직접 확인하고 저장</div>
        <Field label="이름 (한국어)"><Input className="h-12 text-base" value={form.nameKo} onChange={(e) => setForm({ ...form, nameKo: e.target.value })} /></Field>
        <Field label="일본어 이름 (선택)"><Input className="h-12 text-base" value={form.nameJa} onChange={(e) => setForm({ ...form, nameJa: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="지역"><Input className="h-12 text-base" value={form.area} placeholder="도톤보리" onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
          <Field label="종류"><Input className="h-12 text-base" value={form.category} placeholder="라멘" onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
        </div>
        <Field label="주소 (선택)"><Input className="h-12 text-base" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        <Field label="구글 지도 링크 (선택)"><Input className="h-12 text-base" value={form.googleMapsUrl} placeholder="https://maps.app.goo.gl/..." onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })} /></Field>
        <Field label="구글 평점 (선택)" hint="구글 평점·리뷰 수는 유료 API 없이 자동으로 못 가져와요. 알고 있으면 적어 주세요.">
          <Input className="h-12 text-base" inputMode="decimal" placeholder="예: 4.3" value={form.googleRating} onChange={(e) => setForm({ ...form, googleRating: e.target.value })} />
        </Field>
        <Field label="메모 (선택)"><Input className="h-12 text-base" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} /></Field>
        {form.lat !== '' && form.lng !== '' ? (
          <p className={cn('text-xs text-muted-foreground')}>지도 핀 {Number(form.lat).toFixed(5)}, {Number(form.lng).toFixed(5)}</p>
        ) : null}
      </div>
    </EditDrawer>
  )
}
