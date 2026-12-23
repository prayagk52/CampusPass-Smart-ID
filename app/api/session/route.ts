import { env } from 'cloudflare:workers'
import { digest } from '../../../lib/registry.mjs'
import { newSessionToken, verifyPassword } from '../../../lib/password.mjs'
import { sessionCookie, sessionSeconds, sessionToken } from '../../portal-session'

const send = (body: object, status = 200, cookie?: string) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) },
})

export async function POST(request: Request) {
  if (request.headers.get('x-campus') !== 'portal' ||
      request.headers.get('sec-fetch-site') === 'cross-site') {
    return send({ error: 'Use the CampusPass portal.' }, 403)
  }

  const db = env.DB
  if (!db) return send({ error: 'CampusPass database is unavailable.' }, 503)

  try {
    const raw = await request.text()
    if (raw.length > 4096) return send({ error: 'Request too large.' }, 413)
    const input = JSON.parse(raw)
    const prior = sessionToken(request)
    if (input?.action === 'logout') {
      if (prior) await db.prepare('DELETE FROM portal_sessions WHERE token_hash = ?').bind(await digest(prior)).run()
      return send({}, 200, sessionCookie(request))
    }
    if (input?.action !== 'login' || typeof input.email !== 'string' ||
        typeof input.password !== 'string' || input.email.length > 180 ||
        input.password.length < 12 || input.password.length > 256) {
      return send({ error: 'Enter your CampusPass email and password.' }, 400)
    }

    const email = input.email.trim().toLowerCase()
    const password = input.password
    const now = Date.now()
    const account = await db.prepare(
      'UPDATE portal_accounts SET attempts = CASE WHEN retry_at <= ? THEN 1 ELSE attempts + 1 END, retry_at = CASE WHEN retry_at <= ? THEN ? ELSE retry_at END WHERE email = ? AND (retry_at <= ? OR attempts < 8) RETURNING id, password_hash',
    ).bind(now, now, now + 10 * 60 * 1000, email, now)
      .first<{ id: string, password_hash: string }>()
    if (!account || !await verifyPassword(password, account.password_hash)) {
      return send({ error: 'Sign-in failed. Check your details or try again later.' }, 401)
    }

    const token = newSessionToken()
    const statements = [
      db.prepare('UPDATE portal_accounts SET attempts = 0, retry_at = 0 WHERE id = ?').bind(account.id),
      db.prepare('DELETE FROM portal_sessions WHERE expires_at <= ?').bind(now),
      db.prepare('INSERT INTO portal_sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)')
        .bind(await digest(token), account.id, now + sessionSeconds * 1000),
    ]
    if (prior) statements.push(db.prepare('DELETE FROM portal_sessions WHERE token_hash = ?').bind(await digest(prior)))
    await db.batch(statements)
    return send({}, 200, sessionCookie(request, token))
  } catch {
    return send({ error: 'Could not complete sign-in. Check the database setup and try again.' }, 500)
  }
}
