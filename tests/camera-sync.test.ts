import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'
import {acceptSnapshot} from '../packages/client/index.ts'

test('S25/CAM-SYNC: POST /api/camera broadcast cameraMode ke WebSocket LIVE Studio & acceptSnapshot menerimanya', async () => {
  const token = randomUUID()
  const server = buildServer({token, gameId: 'warung-bakso', autoStart: false})
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  const received: Array<{seq: number; cameraMode?: string}> = []
  let ws: WebSocket | undefined
  try {
    ws = new WebSocket(origin.replace('http', 'ws') + '/ws')
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('WS timeout')), 5000)
      ws!.onmessage = e => {
        const snap = JSON.parse(String(e.data))
        received.push({seq: snap.seq, cameraMode: snap.cameraMode})
        if (received.length === 1) { clearTimeout(timer); resolve() }
      }
    })
    assert.equal(received[0].cameraMode, 'default', 'Handshake awal WS wajib mengirim cameraMode default')

    const res = await fetch(`${origin}/api/camera`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({mode: 'orbit'})
    })
    assert.equal(res.status, 200)
    const body = await res.json() as {result: string; cameraMode: string}
    assert.equal(body.result, 'accepted')
    assert.equal(body.cameraMode, 'orbit')

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Broadcast cameraMode tidak diterima WS')), 5000)
      const check = setInterval(() => {
        if (received.some(r => r.cameraMode === 'orbit')) {
          clearInterval(check); clearTimeout(timer); resolve()
        }
      }, 30)
    })

    // acceptSnapshot wajib meloloskan perubahan cameraMode walau seq sama
    assert.equal(
      acceptSnapshot({sessionId: 's1', seq: 5, cameraMode: 'default'}, {sessionId: 's1', seq: 5, cameraMode: 'orbit'}),
      true
    )

    // Mode tidak valid wajib ditolak 400
    const bad = await fetch(`${origin}/api/camera`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({mode: 'invalid-cam'})
    })
    assert.equal(bad.status, 400)
  } finally {
    ws?.close()
    await server.close()
  }
})

test('S25/ANIM-LOG: terminal report mencatat ID [Animasi] dan mode kamera saat gift 3D aktif', async () => {
  const token = randomUUID()
  const logs: string[] = []
  const server = buildServer({token, gameId: 'warung-bakso', autoStart: true, report: line => logs.push(line)})
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  try {
    const op = await fetch(`${origin}/api/operator`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: '{}'
    }).then(r => r.json()) as {sessionId: string}

    await fetch(`${origin}/api/camera`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({mode: 'orbit'})
    })
    await fetch(`${origin}/api/simulate`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({
        sessionId: op.sessionId,
        event: {
          id: randomUUID(), source: 'simulator', timestamp: Date.now(), type: 'GIFT',
          user: {id: 'u1', username: 'SultanLog'},
          data: {giftId: 'corgi', giftName: 'Corgi', count: 1, coins: 299, streakId: 's1', final: true}
        }
      })
    })
    await new Promise(resolve=>setTimeout(resolve,4200))
    assert.ok(logs.some(l => l.includes('[Animasi] gift:corgi | cam=orbit')), `Log [Animasi] wajib mencatat gift:corgi & cam=orbit, aktual: ${logs.join('; ')}`)
  } finally {
    await server.close()
  }
})
