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
  assert.ok(ppExp.categories.includes('GIFT_CALLOUT'))
  assert.ok(ppExp.placeholders.includes('{gift}'))
  assert.equal(ppExp.placeholders.includes('{menu}'), false, 'placeholder tak terpakai tidak boleh ikut diekspor')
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

test('WB-VOICE-PACK: replaceSeed tidak menonaktifkan kategori jika semua entri kategori itu ditolak', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify()
  registerDialogueRoutes(app, {db, stores: {'warung-bakso': adaptWarungDialogueStore(store)}, getActiveGameId: () => 'warung-bakso'})
  try {
    const before = store.list('RANDOM_EVENT').filter(e => e.source === 'seed' && e.enabled).length
    const res = await app.inject({
      method: 'POST',
      url: '/api/dialogue',
      payload: {
        action: 'import', gameId: 'warung-bakso', packGameId: 'warung-bakso', replaceSeed: true,
        entries: [{id: 'voice_pack_rejected', category: 'RANDOM_EVENT', subIntent: 'voice_pack', template: 'Transfer uang sekarang!'}]
      }
    })
    assert.equal(res.statusCode, 400)
    assert.equal(store.list('RANDOM_EVENT').filter(e => e.source === 'seed' && e.enabled).length, before)
  } finally {
    await app.close()
    db.close()
  }
})

test('WB-VOICE-PACK: daftar kategori kosong tidak berarti nonaktifkan seluruh seed di kedua game', async () => {
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const {createPanjatDialogueStore} = await import('../games/panjat-pinang/dialogue-store.ts')
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const warung = createDialogueStore(db)
  const panjat = createPanjatDialogueStore(db)
  try {
    const countWarungSeeds = () => warung.categories.flatMap(category => warung.list(category)).filter(e => e.source === 'seed' && e.enabled).length
    const warungBefore = countWarungSeeds()
    const panjatBefore = panjat.listAll().filter(e => e.source === 'seed' && e.enabled).length
    assert.equal(warung.disableSeeds([]), 0)
    assert.equal(panjat.disableSeeds([]), 0)
    assert.equal(countWarungSeeds(), warungBefore)
    assert.equal(panjat.listAll().filter(e => e.source === 'seed' && e.enabled).length, panjatBefore)
    const otherCategory = panjat.listAll().find(e => e.category !== 'MC_CLIMB')?.category
    assert.ok(otherCategory)
    assert.ok(panjat.disableSeeds(['MC_CLIMB']) > 0)
    assert.equal(panjat.listAll().filter(e => e.source === 'seed' && e.category === 'MC_CLIMB' && e.enabled).length, 0)
    assert.ok(panjat.listAll().some(e => e.source === 'seed' && e.category === otherCategory && e.enabled))
  } finally {
    db.close()
  }
})

test('WB-VOICE-PACK: menerima tepat 500 entri di atas body limit 64 KB dan menolak 501', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify({bodyLimit: 8192})
  registerDialogueRoutes(app, {db, stores: {'warung-bakso': adaptWarungDialogueStore(store)}, getActiveGameId: () => 'warung-bakso'})
  try {
    const entries = Array.from({length: 500}, (_, i) => ({
      id: `voice_500_${String(i).padStart(3, '0')}`,
      category: 'RANDOM_EVENT', subIntent: 'voice_pack', speaker: 'chef', tone: 'comedy',
      template: `Koki sajikan bakso hangat nomor ${String(i).padStart(3, '0')} untuk teman warung yang datang hari ini.`,
      weight: 10
    }))
    const payload = {action: 'import', gameId: 'warung-bakso', packGameId: 'warung-bakso', entries}
    assert.ok(Buffer.byteLength(JSON.stringify(payload)) > 64 * 1024)
    const res = await app.inject({method: 'POST', url: '/api/dialogue', payload})
    assert.equal(res.statusCode, 200)
    assert.equal(res.json().added, 500)

    const tooMany = {...payload, entries: [...entries, {...entries[0]!, id: 'voice_500_extra'}]}
    const rejected = await app.inject({method: 'POST', url: '/api/dialogue', payload: tooMany})
    assert.equal(rejected.statusCode, 400)
  } finally {
    await app.close()
    db.close()
  }
})

test('WB-VOICE-PACK: impor multi-kategori >50 entri dan replaceSeed menonaktifkan seed kategori terkait saja', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify({bodyLimit: 8192})
  registerDialogueRoutes(app, {db, stores: {'warung-bakso': adaptWarungDialogueStore(store)}, getActiveGameId: () => 'warung-bakso'})
  try {
    const entries = Array.from({length: 60}, (_, i) => ({
      id: `vp_bulk_${String(i).padStart(3, '0')}`,
      category: i < 30 ? 'IDLE_FUN' : 'JOIN',
      subIntent: 'voice_pack',
      speaker: 'chef',
      tone: 'lucu-tongkrongan',
      template: i < 30 ? `Kuah hangat nomor ${i} siap diseruput!` : `Selamat datang {name}, kursi ${i} siap!`,
      weight: 80
    }))
    const res = await app.inject({
      method: 'POST',
      url: '/api/dialogue',
      payload: {action: 'import', gameId: 'warung-bakso', packGameId: 'warung-bakso', replaceSeed: true, entries}
    })
    assert.equal(res.statusCode, 200)
    const body = res.json() as {added: number; disabledSeeds: number}
    assert.equal(body.added, 60)
    assert.ok(body.disabledSeeds >= 200)
    assert.equal(store.list('IDLE_FUN').filter(e => e.source === 'seed' && e.enabled).length, 0)
    assert.equal(store.list('IDLE_FUN').filter(e => e.source === 'custom' && e.enabled).length, 30)
    assert.equal(store.list('JOIN').filter(e => e.source === 'seed' && e.enabled).length, 0)
    assert.ok(store.list('SERVE').filter(e => e.source === 'seed' && e.enabled).length >= 100)
  } finally {
    await app.close()
    db.close()
  }
})

test('WB-CUSTOM-STYLE: gaya koki custom seperti gen-z-gaul disimpan utuh, diekspor di tones, dan dipilih engine', async () => {
  const {adaptWarungDialogueStore, registerDialogueRoutes} = await import('../apps/server/dialogue-routes.ts')
  const {createDialogueStore} = await import('../games/warung-bakso/dialogue-store.ts')
  const {createDialogueEngine} = await import('../games/warung-bakso/dialogue-engine.ts')
  const {isLiveRules} = await import('../games/warung-bakso/preset.ts')
  const Fastify = (await import('fastify')).default
  const {DatabaseSync} = await import('node:sqlite')
  assert.equal(isLiveRules({dialogueStyle: 'gen-z-gaul'}), true)
  assert.equal(isLiveRules({dialogueStyle: 'bad style!'}), false)
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const app = Fastify()
  registerDialogueRoutes(app, {db, stores: {'warung-bakso': adaptWarungDialogueStore(store)}, getActiveGameId: () => 'warung-bakso'})
  try {
    const impRes = await app.inject({
      method: 'POST',
      url: '/api/dialogue',
      payload: {
        action: 'import',
        gameId: 'warung-bakso',
        packGameId: 'warung-bakso',
        entries: [
          {id: 'gz_join_01', category: 'JOIN', subIntent: 'custom_style', speaker: 'chef', tone: 'Gen Z Gaul', template: 'Menyala {name}, langsung gas pesan bakso yuk!', weight: 80}
        ]
      }
    })
    assert.equal(impRes.statusCode, 200)
    const listRes = await app.inject({method: 'POST', url: '/api/dialogue', payload: {action: 'list', gameId: 'warung-bakso'}})
    const listBody = listRes.json() as {tones: string[]; entries: {id: string; tone?: string}[]}
    assert.ok(listBody.tones.includes('gen-z-gaul'))
    assert.equal(listBody.entries.find(e => e.id === 'gz_join_01')?.tone, 'gen-z-gaul')

    const engine = createDialogueEngine(store, {random: () => 0.1})
    const picked = engine.next('JOIN', {name: 'Budi'}, 'normal', 'gen-z-gaul')
    assert.ok(picked)
    assert.equal(picked.entryId, 'gz_join_01')
  } finally {
    await app.close()
    db.close()
  }
})
