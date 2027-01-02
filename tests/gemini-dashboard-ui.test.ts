import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {
  getCookieHealthCooldownMs,
  resolveProfileCookieUiStatus
} from '../apps/dashboard/gemini-cookie-status.ts'
import {createGeminiSidecarLifecycle} from '../apps/server/gemini-sidecar-lifecycle.ts'
import {buildServer} from '../apps/server/index.ts'

test('resolveProfileCookieUiStatus membedakan 4 mode dan mencegah false-alarm login Chrome', () => {
  const syncing = resolveProfileCookieUiStatus({
    cookieState: 'invalid',
    healthCode: null,
    isSyncInFlight: true
  })
  assert.equal(syncing.mode, 'syncing')
  assert.equal(syncing.needsChromeLogin, false)

  const expiredOnly = resolveProfileCookieUiStatus({
    cookieState: 'invalid',
    healthCode: null,
    isSyncInFlight: false
  })
  assert.equal(expiredOnly.mode, 'cookie_expired_sync_only')
  assert.equal(expiredOnly.needsChromeLogin, false)
  assert.match(expiredOnly.warningText, /Sync/i)

  for (const code of ['LOGIN_REQUIRED', 'BOT_CHALLENGE'] as const) {
    const needLogin = resolveProfileCookieUiStatus({
      cookieState: 'invalid',
      healthCode: code,
      isSyncInFlight: false
    })
    assert.equal(needLogin.mode, 'login_required')
    assert.equal(needLogin.needsChromeLogin, true)
  }

  const active = resolveProfileCookieUiStatus({
    cookieState: 'active',
    healthCode: 'READY_ALL',
    isSyncInFlight: false
  })
  assert.equal(active.mode, 'active')
  assert.equal(active.needsChromeLogin, false)
  assert.equal(active.warningText, '')

  const savedOffline = resolveProfileCookieUiStatus({
    cookieState: 'unavailable',
    healthCode: 'READY_ALL',
    isSyncInFlight: false
  })
  assert.equal(savedOffline.badgeLabel, 'Cookies: Tersimpan')
  assert.equal(savedOffline.needsChromeLogin, false)
  assert.match(savedOffline.warningText, /sidecar:start/i)
})

test('getCookieHealthCooldownMs memakai 300s saat active dan 25s saat non-aktif', () => {
  assert.equal(getCookieHealthCooldownMs('active'), 300_000)
  assert.equal(getCookieHealthCooldownMs('invalid'), 25_000)
  assert.equal(getCookieHealthCooldownMs('missing'), 25_000)
  assert.equal(getCookieHealthCooldownMs('unavailable'), 25_000)
})

test('API /api/gemini-setup/* memerlukan token, menolak forwarded tunnel, dan memvalidasi profileId', async t => {
  const tempUserData = mkdtempSync(join(tmpdir(), 'liveplay-gemini-setup-'))
  t.after(() => rmSync(tempUserData, {recursive: true, force: true}))
  const app = buildServer({token: 'gemini-setup-tok', userDataDir: tempUserData, clock: false})
  t.after(() => app.close())
  const base = await app.listen({host: '127.0.0.1', port: 0})

  const unauth = await fetch(base + '/api/gemini-setup/status', {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: '{}'
  })
  assert.equal(unauth.status, 401)

  const forwarded = await fetch(base + '/api/gemini-setup/status', {
    method: 'POST',
    headers: {
      authorization: 'Bearer gemini-setup-tok',
      'content-type': 'application/json',
      'x-forwarded-proto': 'https'
    },
    body: '{}'
  })
  assert.equal(forwarded.status, 403)

  const badId = await fetch(base + '/api/gemini-setup/profile/add', {
    method: 'POST',
    headers: {authorization: 'Bearer gemini-setup-tok', 'content-type': 'application/json'},
    body: JSON.stringify({profileId: '../evil', label: 'Bad'})
  })
  assert.equal(badId.status, 400)

  const add = await fetch(base + '/api/gemini-setup/profile/add', {
    method: 'POST',
    headers: {authorization: 'Bearer gemini-setup-tok', 'content-type': 'application/json'},
    body: JSON.stringify({profileId: 'prof_01', label: 'Akun Utama'})
  })
  assert.equal(add.status, 200)
  const added = await add.json() as {profiles: {profileId: string; label: string}[]}
  assert.equal(added.profiles.some(p => p.profileId === 'prof_01' && p.label === 'Akun Utama'), true)

  const del = await fetch(base + '/api/gemini-setup/profile/delete', {
    method: 'POST',
    headers: {authorization: 'Bearer gemini-setup-tok', 'content-type': 'application/json'},
    body: JSON.stringify({profileId: 'prof_01'})
  })
  assert.equal(del.status, 200)
  const afterDel = await del.json() as {profiles: {profileId: string}[]}
  assert.equal(afterDel.profiles.some(p => p.profileId === 'prof_01'), false)
})

test('createGeminiSidecarLifecycle mengelola start idempotent dan stop bersih tanpa proses yatim', async () => {
  let spawns = 0
  let kills = 0
  let running = false
  const lifecycle = createGeminiSidecarLifecycle({
    scriptPath: import.meta.filename,
    cookieDir: tmpdir(),
    sidecarUrl: 'http://127.0.0.1:4981',
    spawnFn: (() => {
      spawns++
      running = true
      return {
        exitCode: null,
        kill() {
          kills++
          running = false
          return true
        },
        once() {}
      }
    }) as unknown as typeof import('node:child_process').spawn,
    checkHealth: async () => running
  })
  assert.equal(lifecycle.isManagedRunning(), false)
  const ok1 = await lifecycle.start()
  assert.equal(ok1, true)
  assert.equal(spawns, 1)
  assert.equal(lifecycle.isManagedRunning(), true)

  // Start kedua idempotent (tidak spawn ganda)
  const ok2 = await lifecycle.start()
  assert.equal(ok2, true)
  assert.equal(spawns, 1)

  lifecycle.stop()
  assert.equal(kills, 1)
  assert.equal(lifecycle.isManagedRunning(), false)
})
