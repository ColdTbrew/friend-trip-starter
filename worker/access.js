// Defense in depth behind Cloudflare Access: verify the Cf-Access-Jwt-Assertion header in the Worker.
// Optional. Set all three Worker variables together.
const keyCache = new Map() // team domain -> { at, keys: Map<kid, CryptoKey> }

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))

async function keysFor(team, refresh) {
  const hit = keyCache.get(team)
  if (hit && !refresh && Date.now() - hit.at < 3600_000) return hit.keys
  const r = await fetch(`${team}/cdn-cgi/access/certs`)
  if (!r.ok) throw new Error('certs ' + r.status)
  const { keys } = await r.json()
  const m = new Map()
  for (const k of keys) {
    if (k.kty !== 'RSA') continue
    m.set(k.kid, await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']))
  }
  keyCache.set(team, { at: Date.now(), keys: m })
  return m
}

export async function verifyAccess(request, env) {
  const team = (env.ACCESS_TEAM_DOMAIN || '').replace(/\/$/, '')
  const aud = env.ACCESS_AUD || ''
  const allow = (env.ALLOWED_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  if (!team || !aud || !allow.length) return { ok: true, enforced: false }
  const token = request.headers.get('cf-access-jwt-assertion') || ''
  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false, why: 'missing token' }
  let header, payload
  try {
    header = JSON.parse(new TextDecoder().decode(b64url(parts[0])))
    payload = JSON.parse(new TextDecoder().decode(b64url(parts[1])))
  } catch { return { ok: false, why: 'bad token' } }
  if (header.alg !== 'RS256') return { ok: false, why: 'alg' }
  let keys = await keysFor(team, false)
  if (!keys.has(header.kid)) keys = await keysFor(team, true)
  const key = keys.get(header.kid)
  if (!key) return { ok: false, why: 'unknown kid' }
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]))
  if (!valid) return { ok: false, why: 'signature' }
  const now = Math.floor(Date.now() / 1000)
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
  if (!auds.includes(aud)) return { ok: false, why: 'aud' }
  if (payload.iss !== team) return { ok: false, why: 'iss' }
  if (typeof payload.exp !== 'number' || payload.exp < now - 30) return { ok: false, why: 'expired' }
  const email = String(payload.email || '').toLowerCase()
  if (!allow.includes(email)) return { ok: false, why: 'not allowed' }
  return { ok: true, enforced: true, email }
}
