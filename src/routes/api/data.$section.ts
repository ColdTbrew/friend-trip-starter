import { createFileRoute } from '@tanstack/react-router'
import { isSection, json, readAll, readJson, writeSection } from '@/server/db'

export const Route = createFileRoute('/api/data/$section')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!isSection(params.section)) return json({ error: 'unknown section' }, 404)
        return json((await readAll())[params.section])
      },
      PUT: async ({ params, request }) => {
        if (!isSection(params.section)) return json({ error: 'unknown section' }, 404)
        const body = await readJson(request)
        if (!body || typeof body.data !== 'object' || !body.data || !Array.isArray(body.data.items))
          return json({ error: 'data.items array required' }, 400)
        return json({ ok: true, ...(await writeSection(params.section, body.data, body.baseUpdatedAt)) })
      },
    },
  },
})
