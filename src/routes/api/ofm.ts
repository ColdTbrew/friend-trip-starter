import { createFileRoute } from '@tanstack/react-router'
import { OFM_UA, ofmAllowed } from '@/lib/tiles'

export const Route = createFileRoute('/api/ofm')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const raw = new URL(request.url).searchParams.get('u') || ''
        const href = ofmAllowed(raw)
        if (!href) return new Response('forbidden', { status: 400 })
        const r = await fetch(href, { headers: { 'user-agent': OFM_UA + ' (' + new URL(request.url).origin + ')', accept: '*/*' }, redirect: 'manual' })
        if (r.status >= 300 && r.status < 400) {
          const loc = r.headers.get('location') || ''
          const next = ofmAllowed(loc.startsWith('http') ? loc : new URL(loc, href).href)
          if (!next) return new Response('redirect blocked', { status: 502 })
          const r2 = await fetch(next, { headers: { 'user-agent': OFM_UA + ' (' + new URL(request.url).origin + ')', accept: '*/*' }, redirect: 'manual' })
          return pipe(r2)
        }
        return pipe(r)
      },
    },
  },
})

function pipe(r: Response) {
  const headers = new Headers()
  const ct = r.headers.get('content-type')
  if (ct) headers.set('content-type', ct)
  headers.set('cache-control', 'private, max-age=86400')
  headers.set('access-control-allow-origin', '*')
  return new Response(r.body, { status: r.status, headers })
}
