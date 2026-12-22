import { createFileRoute } from '@tanstack/react-router'
import { json } from '@/server/db'
import { deleteTicket, getTicket, ticketHeaders } from '@/server/tickets'

export const Route = createFileRoute('/api/tickets/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const row = await getTicket(params.id)
        if (!row) return json({ error: '없어요' }, 404)
        const ab = new ArrayBuffer(row.bytes.byteLength)
        new Uint8Array(ab).set(row.bytes)
        return new Response(ab, {
          headers: {
            ...ticketHeaders(row.mime),
            'content-length': String(row.bytes.byteLength),
            'content-disposition': 'inline',
          },
        })
      },
      DELETE: async ({ params }) => {
        const ok = await deleteTicket(params.id)
        if (!ok) return json({ error: '없어요' }, 404)
        return json({ ok: true })
      },
    },
  },
})
