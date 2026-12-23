import { digest } from '../lib/registry.mjs'

const cookie = 'campuspass_session'
export const sessionSeconds = 8 * 60 * 60

export function sessionToken(request: Request) {
  const entry = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(cookie + '='))
  const token = entry?.slice(cookie.length + 1)
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null
}

export function sessionCookie(request: Request, token = '') {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return cookie + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age='
    + (token ? sessionSeconds : 0) + secure
}

export async function portalUser(db: D1Database, request: Request) {
  const token = sessionToken(request)
  if (!token) return null

  return db.prepare(
    'SELECT a.id AS userId, a.email FROM portal_sessions s JOIN portal_accounts a ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_at > ?',
  ).bind(await digest(token), Date.now()).first<{ userId: string, email: string }>()
}
