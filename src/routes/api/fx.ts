import { createFileRoute } from '@tanstack/react-router'
import { json } from '@/server/db'
import { getFx } from '@/server/live'

export const Route = createFileRoute('/api/fx')({
  server: {
    handlers: {
      GET: async () => json(await getFx()),
    },
  },
})
