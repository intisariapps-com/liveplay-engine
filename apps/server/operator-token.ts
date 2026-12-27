import {randomBytes} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const TOKEN_FILE = 'operator.token'
const VALID_TOKEN = /^[A-Za-z0-9_-]{32,128}$/

/**
 * Memuat token operator persisten (240-bit base64url) dari direktori data lokal pengguna
 * (`%LOCALAPPDATA%\.liveplay\operator.token`, di luar repo Git), atau membuat baru bila belum ada / diminta rotasi.
 */
export function loadOrCreateOperatorToken(dir: string, opts: {rotate?: boolean} = {}): string {
  mkdirSync(dir, {recursive: true})
  const file = join(dir, TOKEN_FILE)
  if (!opts.rotate) {
    try {
      const existing = readFileSync(file, 'utf8').trim()
      if (VALID_TOKEN.test(existing)) return existing
    } catch {
      // File belum ada atau tidak terbaca -> buat baru di bawah.
    }
  }
  const next = randomBytes(30).toString('base64url')
  writeFileSync(file, next + '\n', {encoding: 'utf8', mode: 0o600})
  return next
}
