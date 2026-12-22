import { createFileRoute } from '@tanstack/react-router'
import { isSection, json, listHistory } from '@/server/db'

export const Route = createFileRoute('/api/history')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const name = new URL(request.url).searchParams.get('name') || 'schedule'
        if (!isSection(name)) return json({ error: 'unknown section' }, 404)
        return json({ name, versions: await listHistory(name) })
      },
    },
  },
})
