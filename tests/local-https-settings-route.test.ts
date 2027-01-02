import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildServer} from '../apps/server/index.ts'
import {createLocalHttpsSetupController} from '../apps/server/local-https-routes.ts'

test('local HTTPS status hides filesystem paths from certificate errors', () => {
  const controller = createLocalHttpsSetupController({
    enabled: false,
    configured: true,
    setup: async () => ({ok: false, state: 'failed', message: 'failed'}),
    reason: 'Gagal membaca sertifikat di C:\\Users\\operator\\.liveplay\\certs\\localhost-key.pem'
  })
  assert.deepEqual(controller.status(), {
    state: 'failed', transport: 'http', helperAvailable: true,
    message: 'Sertifikat lokal perlu disiapkan ulang.'
  })
})

test('local HTTPS setup route requires the operator token even with automatic local auth', async () => {
  let calls = 0
  const certBaseDir = mkdtempSync(join(tmpdir(), 'liveplay-https-route-'))
  const app = buildServer({
    token: 'https-setup-token',
    database: ':memory:',
    clock: false,
    localHttps: true,
    localHttpsBaseDir: certBaseDir,
    autoLocalAuth: true,
    localHttpsSetup: async () => {
      calls++
      return {ok: true, state: 'needs-restart', message: 'Sertifikat siap; mulai ulang LivePlay untuk mengaktifkan HTTPS.'}
    }
  })
  try {
    const base = await app.listen({host: '127.0.0.1', port: 0})
    const denied = await fetch(`${base}/api/local-https/setup`, {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'})
    assert.equal(denied.status, 401)
    assert.equal(calls, 0)
    const accepted = await fetch(`${base}/api/local-https/setup`, {
      method: 'POST',
      headers: {authorization: 'Bearer https-setup-token', 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(accepted.status, 200)
    assert.equal(calls, 1)
    assert.deepEqual(await accepted.json(), {
      result: 'accepted',
      ok: true,
      state: 'needs-restart',
      message: 'Sertifikat siap; mulai ulang LivePlay untuk mengaktifkan HTTPS.'
    })
    const operator = await fetch(`${base}/api/operator`, {method: 'POST', headers: {authorization: 'Bearer https-setup-token'}})
    const snapshot = await operator.json() as {localHttps?: {state?: string; transport?: string}}
    assert.equal(snapshot.localHttps?.state, 'needs-restart')
    assert.equal(snapshot.localHttps?.transport, 'http')
  } finally {
    await app.close()
    rmSync(certBaseDir, {recursive: true, force: true})
  }
})

test('local HTTPS setup route returns a safe actionable stage-specific failure', async () => {
  const certBaseDir = mkdtempSync(join(tmpdir(), 'liveplay-https-failed-route-'))
  const app = buildServer({
    token: 'https-setup-token', database: ':memory:', clock: false, localHttps: true, localHttpsBaseDir: certBaseDir,
    localHttpsSetup: async () => ({
      ok: false, state: 'failed', stage: 'acl-protect', code: 'ACL_PROTECT_FAILED',
      message: 'Windows gagal membatasi izin folder sertifikat. Periksa izin folder data LivePlay, lalu coba lagi.'
    })
  })
  try {
    const base = await app.listen({host: '127.0.0.1', port: 0})
    const response = await fetch(`${base}/api/local-https/setup`, {
      method: 'POST', headers: {authorization: 'Bearer https-setup-token', 'content-type': 'application/json'}, body: '{}'
    })
    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      result: 'failed', ok: false, state: 'failed', stage: 'acl-protect', code: 'ACL_PROTECT_FAILED',
      message: 'Windows gagal membatasi izin folder sertifikat. Periksa izin folder data LivePlay, lalu coba lagi.'
    })
  } finally {
    await app.close()
    rmSync(certBaseDir, {recursive: true, force: true})
  }
})

test('local HTTPS setup route blocks forwarded requests and reports an unavailable bundled helper', async () => {
  const certBaseDir = mkdtempSync(join(tmpdir(), 'liveplay-https-unavailable-'))
  const app = buildServer({token: 'https-setup-token', database: ':memory:', clock: false, localHttps: true, localHttpsBaseDir: certBaseDir})
  try {
    const base = await app.listen({host: '127.0.0.1', port: 0})
    const auth = {authorization: 'Bearer https-setup-token', 'content-type': 'application/json'}
    const forwarded = await fetch(`${base}/api/local-https/setup`, {
      method: 'POST', headers: {...auth, 'x-forwarded-proto': 'https'}, body: '{}'
    })
    assert.equal(forwarded.status, 403)
    const unavailable = await fetch(`${base}/api/local-https/setup`, {method: 'POST', headers: auth, body: '{}'})
    assert.equal(unavailable.status, 503)
    assert.deepEqual(await unavailable.json(), {result: 'unavailable', ok: false, state: 'unavailable', message: 'Helper HTTPS lokal tidak tersedia pada paket ini.'})
  } finally {
    await app.close()
    rmSync(certBaseDir, {recursive: true, force: true})
  }
})
