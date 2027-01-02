import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {
  filterGeminiCookies,
  formatNetscapeCookieTxt,
  hasRequiredGeminiCookies,
  isGeminiPageAuthenticated,
  writeNetscapeCookiesAtomically
} from '../services/gemini-sidecar/cookie-harvester/extract-gemini-cookies.mjs'

test('filterGeminiCookies mempertahankan cookie esensial .google.com dan membuang __Host-*, COMPASS, domain asing & expired', () => {
  const now = 2_000_000_000
  const raw = [
    {name: '__Secure-1PSID', value: 'psid_val', domain: '.google.com', path: '/', secure: true, httpOnly: true, expires: now + 3600},
    {name: '__Secure-1PSIDTS', value: 'ts_val', domain: '.google.com', path: '/', secure: true, httpOnly: true, expires: now + 3600},
    {name: '__Host-GAPS', value: 'drop_host', domain: '.google.com', path: '/', secure: true, expires: now + 3600},
    {name: 'COMPASS', value: 'drop_compass', domain: '.google.com', path: '/', secure: true, expires: now + 3600},
    {name: 'SID', value: 'drop_foreign', domain: '.evil.com', path: '/', secure: true, expires: now + 3600},
    {name: 'NID', value: 'drop_expired', domain: '.google.com', path: '/', secure: true, expires: now - 10},
    {name: 'SID', value: 'sid_ok', domain: '.google.com', path: '/', secure: true, expires: 0}
  ]
  const filtered = filterGeminiCookies(raw, now)
  assert.deepEqual(filtered.map(c => c.name), ['__Secure-1PSID', '__Secure-1PSIDTS', 'SID'])
  assert.equal(hasRequiredGeminiCookies(filtered), true)
  assert.equal(hasRequiredGeminiCookies(filtered.slice(0, 1)), false)
})

test('formatNetscapeCookieTxt menghasilkan format Netscape 7-kolom valid tanpa prefix #HttpOnly_', () => {
  const txt = formatNetscapeCookieTxt([
    {name: '__Secure-1PSID', value: 'abc', domain: '.google.com', path: '/', secure: true, httpOnly: true, expires: 1900000000},
    {name: '__Secure-1PSIDTS', value: 'xyz', domain: 'gemini.google.com', path: '/', secure: true, httpOnly: true, expires: 0}
  ])
  assert.match(txt, /^# Netscape HTTP Cookie File/)
  assert.doesNotMatch(txt, /#HttpOnly_/)
  const dataLines = txt.trim().split('\n').filter(l => !l.startsWith('#'))
  assert.equal(dataLines.length, 2)
  assert.equal(dataLines[0], '.google.com\tTRUE\t/\tTRUE\t1900000000\t__Secure-1PSID\tabc')
  assert.equal(dataLines[1], 'gemini.google.com\tFALSE\t/\tTRUE\t0\t__Secure-1PSIDTS\txyz')
})

test('writeNetscapeCookiesAtomically menulis lewat .tmp lalu rename tanpa meninggalkan file temp', t => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-cookie-harv-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  const res = writeNetscapeCookiesAtomically(dir, 'prof_01', [
    {name: '__Secure-1PSID', value: 'v1', domain: '.google.com', path: '/', secure: true, httpOnly: true, expires: 0},
    {name: '__Secure-1PSIDTS', value: 'v2', domain: '.google.com', path: '/', secure: true, httpOnly: true, expires: 0}
  ])
  assert.equal(res.fileName, 'profile_prof_01.txt')
  assert.equal(existsSync(res.finalPath), true)
  assert.equal(existsSync(join(dir, '.tmp_profile_prof_01.txt')), false)
  assert.match(readFileSync(res.finalPath, 'utf8'), /__Secure-1PSID\tv1/)
})

test('isGeminiPageAuthenticated membedakan akun login valid vs LOGIN_REQUIRED', () => {
  assert.equal(isGeminiPageAuthenticated({hasAccountChip: true, hasSignInBtn: false}), true)
  assert.equal(isGeminiPageAuthenticated({hasAccountChip: false, hasSignInBtn: true}), false)
  assert.equal(isGeminiPageAuthenticated({hasAccountChip: true, hasSignInBtn: true}), false)
  assert.equal(isGeminiPageAuthenticated(null), false)
})
