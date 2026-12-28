import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createTunnelConfigStore, isValidNamedTunnelUrl} from '../apps/server/tunnel-config.ts'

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
