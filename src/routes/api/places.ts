import { createFileRoute } from '@tanstack/react-router'
import { json, readJson } from '@/server/db'
import { clientIp, rateLimit, resolvePlace, searchPlaces } from '@/server/places'

export const Route = createFileRoute('/api/places')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ip = clientIp(request)
        const limited = rateLimit(ip)
        if (limited) return json({ error: limited }, 429)
        const q = new URL(request.url).searchParams.get('q') || ''
        if (q.trim().length < 2) return json({ error: '두 글자 이상 입력해 주세요' }, 400)
        try {
          return json({ items: await searchPlaces(q) })
        } catch (e) {
          return json({ error: e instanceof Error ? e.message : '검색에 실패했어요' }, 502)
        }
      },
      POST: async ({ request }) => {
        const ip = clientIp(request)
        const limited = rateLimit(ip)
        if (limited) return json({ error: limited }, 429)
        let body: { text?: string }
        try {
          body = await readJson(request)
        } catch {
          return json({ error: '요청을 읽지 못했어요' }, 400)
        }
        const text = typeof body?.text === 'string' ? body.text.slice(0, 2000) : ''
        if (!text.trim()) return json({ error: '링크나 공유 문구를 붙여 넣어 주세요' }, 400)
        try {
          return json(await resolvePlace(text))
        } catch (e) {
          return json({ error: e instanceof Error ? e.message : '링크를 읽지 못했어요' }, 502)
        }
      },
    },
  },
})
