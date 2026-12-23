const encoder = new TextEncoder()
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
const random = size => crypto.getRandomValues(new Uint8Array(size))

export const newSessionToken = () => hex(random(32))

export async function passwordHash(password, salt = hex(random(16))) {
  const input = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: encoder.encode(salt),
    iterations: 600000,
  }, input, 256)
  return salt + ':' + hex(new Uint8Array(bits))
}

export async function verifyPassword(password, stored) {
  const actual = await passwordHash(password, stored.split(':', 1)[0])
  let difference = stored.length ^ actual.length
  for (let i = 0; i < actual.length; i++) {
    difference |= actual.charCodeAt(i) ^ stored.charCodeAt(i)
  }
  return difference === 0
}
