import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {coerceNamedTunnelUrl, createTunnelConfigStore, extractTunnelToken, isValidNamedTunnelUrl} from '../apps/server/tunnel-config.ts'

test('tunnel-config: validasi URL subdomain menolak http, localhost, IP, dan query', () => {
  assert.equal(isValidNamedTunnelUrl('https://bakso.domainkamu.com'), true)
  assert.equal(isValidNamedTunnelUrl('https://bakso.domainkamu.com/game'), true)
  assert.equal(isValidNamedTunnelUrl('http://bakso.domainkamu.com'), false)
  assert.equal(isValidNamedTunnelUrl('https://localhost'), false)
  assert.equal(isValidNamedTunnelUrl('https://127.0.0.1'), false)
  assert.equal(isValidNamedTunnelUrl('https://bakso.domainkamu.com?x=1'), false)
})

test('tunnel-config: simpan terenkripsi, mask token, pertahankan token saat blank, dan clear', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tunnel-cfg-'))
  try {
    const store = createTunnelConfigStore(dir, {})
    assert.deepEqual(store.publicStatus(), {mode: 'quick', url: '', hasToken: false, maskedToken: '', source: 'none'})
    const saved = store.save({mode: 'named', url: 'https://bakso.example.com/game', token: 'cf-secret-token-123456'})
    assert.equal(saved.mode, 'named')
    assert.equal(saved.url, 'https://bakso.example.com')
    assert.equal(saved.hasToken, true)
    assert.equal(saved.maskedToken, '••••••3456')
    assert.equal(store.load().token, 'cf-secret-token-123456')

    // Kosongkan token saat update URL -> token lama tetap tersimpan
    const updated = store.save({mode: 'named', url: 'https://warung.example.com', token: ''})
    assert.equal(updated.url, 'https://warung.example.com')
    assert.equal(store.load().token, 'cf-secret-token-123456')

    const cleared = store.clear()
    assert.equal(cleared.mode, 'quick')
    assert.equal(cleared.hasToken, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('tunnel-config: coerceNamedTunnelUrl otomatis tambah https:// dan tetap tolak http/localhost/IP', () => {
  assert.equal(coerceNamedTunnelUrl('bakso.domainkamu.com'), 'https://bakso.domainkamu.com')
  assert.equal(coerceNamedTunnelUrl('bakso.domainkamu.com/game/'), 'https://bakso.domainkamu.com')
  assert.equal(coerceNamedTunnelUrl('https://bakso.domainkamu.com/'), 'https://bakso.domainkamu.com')
  assert.equal(coerceNamedTunnelUrl('http://bakso.domainkamu.com'), undefined)
  assert.equal(coerceNamedTunnelUrl('localhost'), undefined)
  assert.equal(coerceNamedTunnelUrl('127.0.0.1'), undefined)
  assert.equal(coerceNamedTunnelUrl('bakso.domainkamu.com?x=1'), undefined)
})

test('tunnel-config: extractTunnelToken bersihkan perintah cloudflared dan kutip', () => {
  assert.equal(extractTunnelToken('eyJtoken123456'), 'eyJtoken123456')
  assert.equal(extractTunnelToken('"eyJtoken123456"'), 'eyJtoken123456')
  assert.equal(extractTunnelToken('cloudflared tunnel run --token eyJtoken123456'), 'eyJtoken123456')
  assert.equal(extractTunnelToken('cloudflared.exe service install eyJtoken123456'), 'eyJtoken123456')
})

test('tunnel-config: save menerima subdomain tanpa https:// dan perintah token utuh', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tunnel-coerce-'))
  try {
    const store = createTunnelConfigStore(dir, {})
    const saved = store.save({
      mode: 'named',
      url: 'bakso.example.com/game',
      token: 'cloudflared tunnel run --token cf-secret-token-987654'
    })
    assert.equal(saved.mode, 'named')
    assert.equal(saved.url, 'https://bakso.example.com')
    assert.equal(saved.maskedToken, '••••••7654')
    assert.equal(store.load().token, 'cf-secret-token-987654')
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})


test('tunnel-config: menyimpan dan memuat mode local-https secara permanen tanpa memerlukan token Cloudflare', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tcfg-local-'))
  try {
    const store = createTunnelConfigStore(dir, {})
    const saved = store.save({mode: 'local-https'})
    assert.equal(saved.mode, 'local-https')
    assert.equal(saved.source, 'dashboard')
    const reloaded = createTunnelConfigStore(dir, {}).publicStatus()
    assert.equal(reloaded.mode, 'local-https')
    assert.equal(reloaded.source, 'dashboard')
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
