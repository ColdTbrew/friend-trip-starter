import app from '@tanstack/react-start/server-entry'
import { verifyAccess } from './access.js'

export default {
  async fetch(request, env, ctx) {
    const auth = await verifyAccess(request, env).catch(() => ({ ok: false }))
    if (!auth.ok) {
      const headers = { 'cache-control': 'no-store' }
      if (new URL(request.url).pathname.startsWith('/api/')) {
        return Response.json({ error: 'login required' }, { status: 401, headers })
      }
      return new Response('로그인이 필요해요. 허용된 계정으로 다시 열어 주세요.', {
        status: 403, headers: { ...headers, 'content-type': 'text/plain; charset=utf-8' },
      })
    }
    return app.fetch(request, env, ctx)
  },
}
