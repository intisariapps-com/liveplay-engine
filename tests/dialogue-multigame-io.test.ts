import assert from 'node:assert/strict'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {buildAiDialoguePrompt, parseDialogueImportText} from '../apps/dashboard/components/sanjung-prompt.ts'

test('Tahap 8: POST /api/dialogue mendukung multi-game, isolasi gameId, dan impor sebagian', async t => {
  const app = buildServer({token: 'test', clock: false})
  const url = await app.listen({host: '127.0.0.1', port: 0})
  t.after(() => app.close())
  const post = (path: string, body: unknown) =>
    fetch(url + path, {
      method: 'POST',
      headers: {authorization: 'Bearer test', 'content-type': 'application/json'},
      body: JSON.stringify(body)
    })

  // 1. Warung Bakso export menyertakan schemaVersion, gameId, categories, placeholders
  const wbExp = await (await post('/api/dialogue', {action: 'export'})).json() as {
    result: string; schemaVersion: number; gameId: string; categories: string[]; placeholders: string[]; count: number
  }
  assert.equal(wbExp.result, 'accepted')
  assert.equal(wbExp.schemaVersion, 1)
  assert.equal(wbExp.gameId, 'warung-bakso')
  assert.ok(wbExp.categories.includes('LIKE'))
  assert.ok(wbExp.placeholders.includes('{name}'))

  // 2. Switch ke Panjat Pinang -> /api/dialogue TIDAK lagi 409 wrong_game!
  assert.equal((await post('/api/game/switch', {gameId: 'panjat-pinang', force: true})).status, 200)
  const ppListRes = await post('/api/dialogue', {action: 'export'})
  assert.equal(ppListRes.status, 200)
  const ppExp = await ppListRes.json() as {
    result: string; schemaVersion: number; gameId: string; speakerMap: Record<string, string>; categories: string[]; placeholders: string[]; count: number
  }
  assert.equal(ppExp.result, 'accepted')
  assert.equal(ppExp.gameId, 'panjat-pinang')
  assert.equal(ppExp.speakerMap.chef, 'MC 17-an')
  assert.equal(ppExp.speakerMap.customer, 'Warga Desa')
  assert.ok(ppExp.categories.includes('MC_CLIMB'))
  assert.ok(ppExp.placeholders.includes('{username}'))
  assert.ok(ppExp.placeholders.includes('{prize}'))
  assert.ok(ppExp.placeholders.includes('{attempt}'))
  assert.ok(ppExp.placeholders.includes('{vipName}'))
  assert.equal(ppExp.placeholders.includes('{gift}'), false, 'placeholder tak terpakai tidak boleh ikut diekspor')
  assert.ok(ppExp.count >= 40)

  // 3. Impor paket dengan packGameId salah (warung-bakso ke panjat-pinang) wajib ditolak 400
  const wrongPack = await post('/api/dialogue', {
    action: 'import',
    packGameId: 'warung-bakso',
    entries: [{id: 'pp_wrong_1', category: 'MC_CLIMB', subIntent: 'ai', template: 'Ayo manjat bareng {name}!', weight: 10}]
  })
  assert.equal(wrongPack.status, 400)

  // 4. Impor paket valid untuk panjat-pinang berhasil & toggle bekerja
  const okImp = await post('/api/dialogue', {
    action: 'import',
    packGameId: 'panjat-pinang',
    entries: [{id: 'pp_ai_001', category: 'MC_CLIMB', subIntent: 'ai', template: 'Seru banget nih, ayo ketik PINANG bareng {name}!', weight: 12}]
  })
  assert.equal(okImp.status, 200)
  const afterImp = await (await post('/api/dialogue', {action: 'list'})).json() as {entries: {id: string; enabled: boolean}[]}
  assert.ok(afterImp.entries.some(e => e.id === 'pp_ai_001'))
  assert.equal((await post('/api/dialogue', {action: 'toggle', id: 'pp_ai_001', enabled: false})).status, 200)

  // 5. Impor sebagian: entri valid masuk, entri hard-sell ditolak beserta alasan; allowBanned=true mengizinkan atas izin pengguna
  const partialImp = await post('/api/dialogue', {
    action: 'import',
    packGameId: 'panjat-pinang',
    entries: [
      {id: 'pp_rb_ok', category: 'MC_CLIMB', subIntent: 'ai', template: 'Semangat 17-an semuanya!', weight: 10},
      {id: 'pp_rb_bad', category: 'MC_CLIMB', subIntent: 'ai', template: 'Wajib kirim gift sekarang juga!', weight: 10}
    ]
  })
  assert.equal(partialImp.status, 200)
  const partialBody = await partialImp.json() as {added: number; rejected: {id: string; reason: string}[]}
  assert.equal(partialBody.added, 1)
  assert.equal(partialBody.rejected.length, 1)
  assert.equal(partialBody.rejected[0]?.id, 'pp_rb_bad')
  const afterPartial = await (await post('/api/dialogue', {action: 'list'})).json() as {entries: {id: string}[]}
  assert.equal(afterPartial.entries.some(e => e.id === 'pp_rb_ok'), true)
  assert.equal(afterPartial.entries.some(e => e.id === 'pp_rb_bad'), false)

  const overrideImp = await post('/api/dialogue', {
    action: 'import',
    packGameId: 'panjat-pinang',
    allowBanned: true,
    entries: [
      {id: 'pp_rb_bad', category: 'MC_CLIMB', subIntent: 'ai', template: 'Wajib kirim gift sekarang juga!', weight: 10}
    ]
  })
  assert.equal(overrideImp.status, 200)
  const afterOverride = await (await post('/api/dialogue', {action: 'list'})).json() as {entries: {id: string}[]}
  assert.equal(afterOverride.entries.some(e => e.id === 'pp_rb_bad'), true)
})

test('Tahap 8: buildAiDialoguePrompt & parseDialogueImportText mendukung blok kode markdown dari Gemini/ChatGPT', () => {
  const prompt = buildAiDialoguePrompt('panjat-pinang', ['MC_CLIMB', 'SOFT_CTA'], ['{name}', '{height}'])
  assert.match(prompt, /panjat-pinang/)
  assert.match(prompt, /MC_CLIMB/)
  assert.match(prompt, /\{name\}/)
  assert.match(prompt, /"schemaVersion":\s*1/)
  assert.match(prompt, /FYP-Safe|hard-sell/i)

  const parsed = parseDialogueImportText('```json\n{"schemaVersion":1,"gameId":"panjat-pinang","entries":[{"id":"a1","category":"MC_CLIMB","template":"Gas!"}]}\n```')
  assert.equal(parsed.packGameId, 'panjat-pinang')
  assert.equal(parsed.entries.length, 1)

  const focused = buildAiDialoguePrompt(
    'warung-bakso',
    ['BAKSO_FOLLOW_REQUIRED', 'VIP_ACCESS', 'SERVE'],
    ['{name}', '{seconds}', '{weatherNow}'],
    30,
    {chef: 'Koki Warung', customer: 'Gadis / Tamu'},
    {category: 'BAKSO_FOLLOW_REQUIRED', dialogueStyle: 'lucu-tongkrongan'}
  )
  assert.match(focused, /Buatkan 30 kalimat/)
  assert.match(focused, /"category" WAJIB tepat "BAKSO_FOLLOW_REQUIRED"/)
  assert.match(focused, /Placeholder aktual yang tersedia untuk kategori ini: \{name\}\./)
  assert.doesNotMatch(focused, /\{weatherNow\}/)
  assert.match(focused, /lucu-tongkrongan/)
})

test('S23: POST /api/dialogue memetakan speaker/tone saat impor dan mendukung clear bank', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify()
  registerDialogueRoutes(app, {
    db,
    stores: {'warung-bakso': adaptWarungDialogueStore(store)},
    getActiveGameId: () => 'warung-bakso'
  })
  try {
    const clearRes = await app.inject({method: 'POST', url: '/api/dialogue', payload: {action: 'clear', gameId: 'warung-bakso'}})
    assert.equal(clearRes.statusCode, 200)
    assert.equal(store.count(), 0)

    const impRes = await app.inject({
      method: 'POST',
      url: '/api/dialogue',
      payload: {
        action: 'import',
        gameId: 'warung-bakso',
        packGameId: 'warung-bakso',
        entries: [{id: 'wb_tone_1', category: 'FOLLOW', subIntent: 'ai_pack', speaker: 'customer', tone: 'lucu-tongkrongan', template: 'Halo {name}, mantap banget!', weight: 12}]
      }
    })
    assert.equal(impRes.statusCode, 200)
    const listRes = await app.inject({method: 'POST', url: '/api/dialogue', payload: {action: 'list', gameId: 'warung-bakso'}})
    const listBody = JSON.parse(listRes.body) as {entries: {id: string; speaker?: string; tone?: string}[]}
    const saved = listBody.entries.find(e => e.id === 'wb_tone_1')
    assert.equal(saved?.speaker, 'customer')
    assert.equal(saved?.tone, 'comedy')
  } finally {
    await app.close()
    db.close()
  }
})

test('S23: impor 50 entri JSON melebihi body limit umum 8 KB tetap diterima', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify({bodyLimit: 8192})
  registerDialogueRoutes(app, {db, stores: {'warung-bakso': adaptWarungDialogueStore(store)}, getActiveGameId: () => 'warung-bakso'})
  try {
    const payload = {action: 'import', gameId: 'warung-bakso', packGameId: 'warung-bakso', entries: Array.from({length: 50}, (_, i) => ({
      id: `large_pack_${String(i).padStart(3, '0')}`, category: 'RANDOM_EVENT', subIntent: 'ai_pack',
      speaker: 'chef', tone: 'lucu-tongkrongan', template: `Halo {name}, ${'bakso '.repeat(7)}${i}!`, weight: 12
    }))}
    assert.ok(Buffer.byteLength(JSON.stringify(payload)) > 8192)
    const res = await app.inject({method: 'POST', url: '/api/dialogue', payload})
    assert.equal(res.statusCode, 200)
    assert.equal(res.json().added, 50)
  } finally {
    await app.close()
    db.close()
  }
})
