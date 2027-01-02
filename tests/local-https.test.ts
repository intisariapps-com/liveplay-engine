import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {isAllowedLocalOrigin, resolveLocalHttps} from '../apps/server/local-https.ts'
import {buildServer} from '../apps/server/index.ts'

test('local-https: fallback ke HTTP ketika berkas sertifikat belum ada', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-https-missing-'))
  try {
    const result = resolveLocalHttps(dir, {})
    assert.equal(result.enabled, false)
    assert.equal(result.key, undefined)
    assert.equal(result.cert, undefined)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('local-https: fallback ke HTTP ketika sertifikat tidak lengkap atau kosong', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-https-partial-'))
  try {
    const certsDir = join(dir, 'certs')
    mkdirSync(certsDir, {recursive: true})
    writeFileSync(join(certsDir, 'localhost.pem'), '', 'utf8')
    const result = resolveLocalHttps(dir, {})
    assert.equal(result.enabled, false)
    assert.ok(result.reason)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('local-https: LIVEPLAY_LOCAL_HTTPS=0 memaksa HTTP meski sertifikat tersedia', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-https-off-'))
  try {
    const certsDir = join(dir, 'certs')
    mkdirSync(certsDir, {recursive: true})
    writeFileSync(join(certsDir, 'localhost.pem'), 'dummy-cert', 'utf8')
    writeFileSync(join(certsDir, 'localhost-key.pem'), 'dummy-key', 'utf8')
    const enabled = resolveLocalHttps(dir, {})
    assert.equal(enabled.enabled, true)
    assert.equal(enabled.cert?.toString('utf8'), 'dummy-cert')
    assert.equal(enabled.key?.toString('utf8'), 'dummy-key')

    const disabled = resolveLocalHttps(dir, {LIVEPLAY_LOCAL_HTTPS: '0'})
    assert.equal(disabled.enabled, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('local-https: sertifikat user-data didahulukan dari cert repo, tanpa mengubah fallback dev', () => {
  const repoDir = mkdtempSync(join(tmpdir(), 'liveplay-https-repo-'))
  const userDir = mkdtempSync(join(tmpdir(), 'liveplay-https-user-'))
  try {
    mkdirSync(join(repoDir, 'certs'), {recursive: true})
    mkdirSync(join(userDir, 'certs'), {recursive: true})
    writeFileSync(join(repoDir, 'certs', 'localhost.pem'), 'repo-cert')
    writeFileSync(join(repoDir, 'certs', 'localhost-key.pem'), 'repo-key')
    writeFileSync(join(userDir, 'certs', 'localhost.pem'), 'user-cert')
    writeFileSync(join(userDir, 'certs', 'localhost-key.pem'), 'user-key')
    const installed = resolveLocalHttps(repoDir, {}, userDir)
    assert.equal(installed.cert?.toString(), 'user-cert')
    const dev = resolveLocalHttps(repoDir, {})
    assert.equal(dev.cert?.toString(), 'repo-cert')
  } finally {
    rmSync(repoDir, {recursive: true, force: true})
    rmSync(userDir, {recursive: true, force: true})
  }
})

test('local-https: isAllowedLocalOrigin memvalidasi skema http/https dan menolak origin asing', () => {
  assert.equal(isAllowedLocalOrigin('http://127.0.0.1:3210', '127.0.0.1:3210', false), true)
  assert.equal(isAllowedLocalOrigin('https://127.0.0.1:3210', '127.0.0.1:3210', false), false)
  assert.equal(isAllowedLocalOrigin('https://127.0.0.1:3210', '127.0.0.1:3210', true), true)
  assert.equal(isAllowedLocalOrigin('http://127.0.0.1:3210', '127.0.0.1:3210', true), false)
  assert.equal(isAllowedLocalOrigin('https://evil.example', '127.0.0.1:3210', true), false)
  assert.equal(isAllowedLocalOrigin(undefined, '127.0.0.1:3210', true), true)
})

test('server: route alias GET /game.html menyajikan game HTML setara /game', async () => {
  const srv = buildServer({token: 'test-token-https-alias', database: ':memory:', clock: false, localHttps: false})
  try {
    const base = await srv.listen({host: '127.0.0.1', port: 0})
    const res = await fetch(`${base}/game.html`)
    assert.equal(res.status, 200)
    const body = await res.text()
    assert.match(body, /<div id="root"><\/div>/)
  } finally {
    await srv.close()
  }
})
