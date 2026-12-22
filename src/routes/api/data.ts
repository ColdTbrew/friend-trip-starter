import { createFileRoute } from '@tanstack/react-router'
import { json, readAll, readJson, writeSection } from '@/server/db'
import { SECTIONS } from '@/lib/types'

export const Route = createFileRoute('/api/data')({
  server: {
    handlers: {
      GET: async () => json({ sections: await readAll(), serverTime: Date.now() }),
      PUT: async ({ request }) => {
        const body = await readJson(request)
        const out: Record<string, unknown> = {}
        for (const n of SECTIONS) {
          const s = body?.sections?.[n]
          if (s && typeof s.data === 'object' && s.data) out[n] = await writeSection(n, s.data, s.baseUpdatedAt)
        }
        return json({ ok: true, sections: out })
      },
    },
  },
})
