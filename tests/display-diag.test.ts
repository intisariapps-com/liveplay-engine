import assert from 'node:assert/strict'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {createDisplayDiagnostics} from '../apps/server/display-diag.ts'

test('display-diag unit: menghitung accepted, rejected, dan dropped secara terpisah', () => {
  const diag = createDisplayDiagnostics()
  diag.accepted(100)
  diag.rejected(403, 'proto', 200)
  diag.rejected(409, 'stale', 300)
  diag.dropped('hidden')
  diag.dropped('preview')
  diag.dropped('stale')
  const snap = diag.read()
  assert.equal(snap.accepted, 1)
  assert.equal(snap.rejected403, 1)
  assert.equal(snap.rejected409, 1)
  assert.equal(snap.droppedHidden, 1)
  assert.equal(snap.droppedPreview, 1)
  assert.equal(snap.droppedStale, 1)
  assert.equal(snap.lastAcceptedAt, 100)
  assert.deepEqual(snap.lastRejected, {at: 300, code: 409, reason: 'stale'})
})

test('server integration: /api/operator melaporkan displayReports untuk accepted, rejected 403/409, hidden, dan preview', async () => {
  const app = buildServer({clock: false, token: 'test-token-diag-123456'})
  const baseUrl = await app.listen({host: '127.0.0.1', port: 0})
  const headers = {Authorization: 'Bearer test-token-diag-123456', 'Content-Type': 'application/json'}
  try {
    const readOp = async () => {
      const res = await fetch(baseUrl + '/api/operator', {method: 'POST', headers, body: '{}'})
      assert.equal(res.status, 200)
      return await res.json() as {sessionId: string; displayReports: ReturnType<ReturnType<typeof createDisplayDiagnostics>['read']>}
    }
    const {sessionId} = await readOp()

    // 1. Valid local game report (hidden=true)
    const rHidden = await fetch(baseUrl + '/api/display', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: baseUrl},
      body: JSON.stringify({sessionId, displayId: '11111111-1111-4111-8111-111111111111', kind: 'game', frames: 5, connected: true, hidden: true})
    })
    assert.equal(rHidden.status, 204)

    // 2. Preview report
    const rPreview = await fetch(baseUrl + '/api/display', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: baseUrl},
      body: JSON.stringify({sessionId, displayId: '22222222-2222-4222-8222-222222222222', kind: 'preview', frames: 2, connected: true, hidden: false})
    })
    assert.equal(rPreview.status, 204)

    // 3. Stale sessionId -> 409
    const rStale = await fetch(baseUrl + '/api/display', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: baseUrl},
      body: JSON.stringify({sessionId: 'stale-session', displayId: '33333333-3333-4333-8333-333333333333', kind: 'game', frames: 1, connected: true, hidden: false})
    })
    assert.equal(rStale.status, 409)

    // 4. Wrong Origin -> 403
    const rOrigin = await fetch(baseUrl + '/api/display', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: 'https://evil.example'},
      body: JSON.stringify({sessionId, displayId: '44444444-4444-4444-8444-444444444444', kind: 'game', frames: 1, connected: true, hidden: false})
    })
    assert.equal(rOrigin.status, 403)

    const {displayReports} = await readOp()
    assert.equal(displayReports.accepted, 2)
    assert.equal(displayReports.droppedHidden, 1)
    assert.equal(displayReports.droppedPreview, 1)
    assert.equal(displayReports.rejected409, 1)
    assert.equal(displayReports.rejected403, 1)
    assert.deepEqual(displayReports.lastRejected?.reason, 'origin')
  } finally {
    await app.close()
  }
})
