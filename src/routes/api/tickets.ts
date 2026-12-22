import { createFileRoute } from '@tanstack/react-router'
import { json } from '@/server/db'
import { addTicket, listTickets, MAX_TICKET_BYTES, validScheduleId } from '@/server/tickets'

export const Route = createFileRoute('/api/tickets')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const scheduleId = new URL(request.url).searchParams.get('schedule_id') || ''
        if (scheduleId && !validScheduleId(scheduleId)) return json({ error: 'bad schedule' }, 400)
        const items = await listTickets(scheduleId || undefined)
        return new Response(JSON.stringify({ items }), {
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' },
        })
      },
      POST: async ({ request }) => {
        const len = Number(request.headers.get('content-length') || 0)
        if (len > MAX_TICKET_BYTES + 16 * 1024) return json({ error: '사진이 너무 커요' }, 413)
        let form: FormData
        try { form = await request.formData() }
        catch { return json({ error: '올린 내용을 읽지 못했어요' }, 400) }
        const file = form.get('file')
        if (!(file instanceof File)) return json({ error: '사진을 골라 주세요' }, 400)
        if (file.size > MAX_TICKET_BYTES) return json({ error: '사진이 너무 커요' }, 413)
        const bytes = new Uint8Array(await file.arrayBuffer())
        const width = Number(form.get('width') || '') || undefined
        const height = Number(form.get('height') || '') || undefined
        const out = await addTicket({
          scheduleId: String(form.get('schedule_id') || ''),
          label: String(form.get('label') || ''),
          declaredMime: file.type || '',
          bytes,
          width,
          height,
        })
        if ('error' in out) return json({ error: out.error }, out.status)
        return json({ ok: true, item: out }, 201)
      },
    },
  },
})
