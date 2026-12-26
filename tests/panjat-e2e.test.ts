import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {getGame, listGames} from '../games/registry.ts'
import {buildServer} from '../apps/server/index.ts'
import {PANJAT_GIFTS, resolvePanjatGift, simulatorPanjatGift} from '../games/panjat-pinang/gifts.ts'
import {panjatDefaults, isPanjatPreset, isPanjatLiveRules, buildSessionConfig} from '../games/panjat-pinang/preset.ts'

test('v0.0.0-beta registry mendaftarkan panjat-pinang secara terisolasi bersama warung-bakso', () => {
  const games = listGames()
  assert.ok(games.some(g => g.gameId === 'warung-bakso'))
  assert.ok(games.some(g => g.gameId === 'panjat-pinang' && g.title === 'Panjat Pinang 3D'))

  const entry = getGame('panjat-pinang')
  assert.ok(entry)
  assert.equal(entry.isPreset(entry.defaultPreset), true)
  assert.equal(entry.isLiveRules({durationMinutes: 60}), true)
  assert.equal(entry.isLiveRules({durationMinutes: 999}), false)

  assert.equal(PANJAT_GIFTS.length, 14)
  assert.equal(PANJAT_GIFTS.filter(g => g.side === 'helper').length, 6)
  assert.equal(PANJAT_GIFTS.filter(g => g.side === 'troll').length, 8)
  assert.equal(resolvePanjatGift('5655').key, 'rose')
  assert.equal(resolvePanjatGift('parfum').key, 'parfum')
  assert.equal(resolvePanjatGift('donat').key, 'donat')
  assert.equal(resolvePanjatGift('6267').key, 'corgi')
  assert.equal(simulatorPanjatGift('galaxy').giftName, 'Galaxy')

  const cfg60 = buildSessionConfig(60)
  assert.equal(cfg60.phases.length, 4)
  assert.equal(cfg60.waveLoopEnabled, false)
  const cfg120 = buildSessionConfig(120)
  assert.equal(cfg120.waveLoopEnabled, true)
  assert.equal(isPanjatPreset(panjatDefaults), true)
  assert.equal(isPanjatLiveRules({durationMinutes: 30, autoDemo: true}), true)
})

test('v0.0.0-beta server panjat-pinang melayani /game/panjat-pinang & aset bundle terpisah tanpa mengganggu warung-bakso', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-panjat-v0-'))
  const db = join(dir, 'settings.db')
  const token = 'panjat-v0-token'
  const app = buildServer({gameId: 'panjat-pinang', token, database: db, evalChat: false})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  try {
    const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
    const opRes = await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})
    assert.equal(opRes.status, 200)
    const op = await opRes.json()
    assert.equal(op.gameId, 'panjat-pinang')
    assert.equal(op.gameTitle, 'Panjat Pinang 3D')

    const htmlRes = await fetch(origin + '/game/panjat-pinang')
    assert.equal(htmlRes.status, 200)
    const html = await htmlRes.text()
    assert.match(html, /game-panjat-pinang\.js/)
    assert.match(html, /game-panjat-pinang\.css/)

    const jsRes = await fetch(origin + '/game-panjat-pinang.js')
    assert.equal(jsRes.status, 200)
    assert.ok((await jsRes.text()).length > 100)
    const cssRes = await fetch(origin + '/game-panjat-pinang.css')
    assert.equal(cssRes.status, 200)
    assert.ok((await cssRes.text()).length > 20)

    // Route game lain ditolak 404
    const wrongRes = await fetch(origin + '/game/warung-bakso')
    assert.equal(wrongRes.status, 404)
    await wrongRes.text()

    // Mulai sesi & verifikasi event diterima
    const startRes = await fetch(origin + '/api/session/start', {method: 'POST', headers: auth, body: '{}'})
    assert.equal(startRes.status, 200)
    await startRes.text()
    const simRes = await fetch(origin + '/api/simulate', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        sessionId: op.sessionId,
        event: {
          id: 'p0-1',
          source: 'simulator',
          timestamp: Date.now(),
          user: {id: 'u1', username: 'Budi'},
          type: 'COMMENT',
          data: {message: 'NAIK'}
        }
      })
    })
    assert.equal(simRes.status, 200)
    assert.equal((await simRes.json()).result, 'accepted')
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
