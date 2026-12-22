import { createFileRoute } from '@tanstack/react-router'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { readAll } from '@/server/db'

export const Route = createFileRoute('/api/calendar.ics')({
  server: {
    handlers: {
      GET: async () => {
        const all = await readAll()
        const body = buildIcs(all.schedule.data.items)
        return new Response(body, {
          headers: {
            'content-type': 'text/calendar; charset=utf-8',
            'content-disposition': `inline; filename="${ICS_FILENAME}"`,
            'cache-control': 'private, no-store',
          },
        })
      },
    },
  },
})
