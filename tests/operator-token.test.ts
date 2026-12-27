import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {loadOrCreateOperatorToken} from '../apps/server/operator-token.ts'
import {buildServer} from '../apps/server/index.ts'

test('S17 loadOrCreateOperatorToken mempertahankan token lintas restart dan mendukung rotasi eksplisit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lp-op-tok-'))
  try {
    const first = loadOrCreateOperatorToken(dir)
    assert.ok(first.length >= 32)
    assert.match(first, /^[A-Za-z0-9_-]+$/)

    // Simulasi restart server -> token harus identik!
    const second = loadOrCreateOperatorToken(dir)
    assert.equal(second, first)

    // Rotasi eksplisit -> token berubah dan persisten
    const rotated = loadOrCreateOperatorToken(dir, {rotate: true})
    assert.notEqual(rotated, first)
    assert.equal(loadOrCreateOperatorToken(dir), rotated)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('S17 POST /api/auth/sync menegakkan 5 guard keamanan (autoLocalAuth, loopback, anti-tunnel, Origin, Sec-Fetch-Site) & rotasi live', async () => {
  // 1. Bawaan buildServer (autoLocalAuth=false): sync HARUS ditolak 403 agar mode strict tetap ketat
  const strictApp = buildServer({token: 'strict-token', clock: false, evalChat: false})
  const strictOrigin = await strictApp.listen({host: '127.0.0.1', port: 0})
  try {
    const r = await fetch(strictOrigin + '/api/auth/sync', {
      method: 'POST',
      headers: {Origin: strictOrigin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json'},
      body: '{}'
    })
    assert.equal(r.status, 403)
    await r.text()
  } finally {
    await strictApp.close()
  }

  // 2. Mode autoLocalAuth=true (CLI lokal): lolos hanya bila 5 guard terpenuhi
  const app = buildServer({token: 'tok-awal-123', autoLocalAuth: true, clock: false, evalChat: false})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  try {
    // 2a. Ditolak bila dari Cloudflare Tunnel (x-forwarded-proto: https)
    const rTunnel = await fetch(origin + '/api/auth/sync', {
      method: 'POST',
      headers: {
        Origin: origin,
        'Sec-Fetch-Site': 'same-origin',
        'X-Forwarded-Proto': 'https',
        'Content-Type': 'application/json'
      },
      body: '{}'
    })
    assert.equal(rTunnel.status, 403)
    await rTunnel.text()

    // 2b. Ditolak bila Sec-Fetch-Site bukan same-origin atau hilang
    for (const sfs of [undefined, 'cross-site', 'none']) {
      const hdrs: Record<string, string> = {Origin: origin, 'Content-Type': 'application/json'}
      if (sfs) hdrs['Sec-Fetch-Site'] = sfs
      const rBad = await fetch(origin + '/api/auth/sync', {method: 'POST', headers: hdrs, body: '{}'})
      assert.equal(rBad.status, 403, `Sec-Fetch-Site=${String(sfs)} harus ditolak`)
      await rBad.text()
    }

    // 2c. Lulus bila seluruh 5 guard terpenuhi -> terima token aktif
    const rOk = await fetch(origin + '/api/auth/sync', {
      method: 'POST',
      headers: {Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json'},
      body: '{}'
    })
    assert.equal(rOk.status, 200)
    const body1 = await rOk.json() as {result: string; token: string}
    assert.equal(body1.result, 'accepted')
    assert.equal(body1.token, 'tok-awal-123')

    // 2d. Rotasi token live -> token lama langsung 401, lalu /api/auth/sync memberi token baru yang langsung 200!
    const rotate = app.getDecorator<(next: string) => void>('rotateToken')
    rotate('tok-baru-999')

    const rOld = await fetch(origin + '/api/operator', {
      method: 'POST',
      headers: {Authorization: 'Bearer tok-awal-123', 'Content-Type': 'application/json'},
      body: '{}'
    })
    assert.equal(rOld.status, 401)
    await rOld.text()

    const rSync2 = await fetch(origin + '/api/auth/sync', {
      method: 'POST',
      headers: {Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json'},
      body: '{}'
    })
    assert.equal(rSync2.status, 200)
    const body2 = await rSync2.json() as {token: string}
    assert.equal(body2.token, 'tok-baru-999')

    const rNew = await fetch(origin + '/api/operator', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + body2.token, 'Content-Type': 'application/json'},
      body: '{}'
    })
    assert.equal(rNew.status, 200)
    await rNew.text()
  } finally {
    await app.close()
  }
})
