import { createFileRoute } from '@tanstack/react-router'
import { json } from '@/server/db'
import { getWeather } from '@/server/live'

export const Route = createFileRoute('/api/weather')({
  server: {
    handlers: {
      GET: async () => json(await getWeather()),
    },
  },
})
