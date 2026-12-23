import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { randomUUID } from 'node:crypto'
import { passwordHash } from '../lib/password.mjs'

const [inputEmail, role = 'member'] = process.argv.slice(2)
const email = inputEmail?.trim().toLowerCase()
if (!email || email.length > 180 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !['admin', 'member'].includes(role)) {
  console.error('Usage: npm run account:create -- person@example.com admin|member')
  process.exit(1)
}
if (!process.stdin.isTTY) {
  console.error('Run this command in an interactive terminal.')
  process.exit(1)
}

const hidden = new Writable({ write(_chunk, _encoding, callback) { callback() } })
const terminal = createInterface({ input: process.stdin, output: hidden, terminal: true })
terminal.on('SIGINT', () => process.exit(130))
let password
try {
  process.stderr.write('CampusPass password (12–256 characters, hidden): ')
  password = await terminal.question('')
  process.stderr.write('\nConfirm password (hidden): ')
  const confirmation = await terminal.question('')
  if (password.length < 12 || password.length > 256 || password !== confirmation) {
    console.error('\nPasswords must match and contain 12–256 characters.')
    process.exitCode = 1
  }
} finally {
  terminal.close()
  process.stderr.write('\n')
}

if (!process.exitCode) {
  const quote = value => "'" + value.replaceAll("'", "''") + "'"
  const scratch = mkdtempSync(join(tmpdir(), 'campuspass-account-'))
  try {
    const sql = 'INSERT INTO portal_accounts (id, email, password_hash, admin) VALUES ('
      + [quote(randomUUID()), quote(email), quote(await passwordHash(password)), Number(role === 'admin')].join(', ')
      + ');\n'
    const file = join(scratch, 'account.sql')
    writeFileSync(file, sql, { mode: 0o600 })
    execFileSync(process.execPath, [
      '--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js',
      'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json',
      '--persist-to', '.wrangler/state', '--file', file,
    ], { stdio: 'inherit' })
    console.log('CampusPass account created for ' + email)
  } catch {
    console.error('Account creation failed. Apply the login migration and check for an existing account.')
    process.exitCode = 1
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}
