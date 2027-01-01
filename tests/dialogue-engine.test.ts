import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync, rmdirSync, unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {dialogueCategories, seedDialogueEntries} from '../games/warung-bakso/dialogue-seed.ts'
import {expandDialogueVariety} from '../games/warung-bakso/dialogue-variety.ts'

test('V5 Fase 1: setiap kategori memiliki empat slot fragmen yang dapat dikombinasikan', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const engine = createDialogueEngine(store, {random: () => 0.42})
    for (const category of dialogueCategories) {
      engine.reset()
      assert.deepEqual(new Set(store.fragments(category).map(fragment => fragment.slot)), new Set(['A','B','C','D']), category)
      assert.ok(engine.next(category, {name:'Rani',gift:'Mawar',menu:'Bakso'})?.text)
    }
  } finally { db.close() }
})

test('V5: bank seed termasuk 100+ ucapan bayar dimuat sekali dan edit lokal bertahan saat store dibuka ulang', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-dialogue-'))
  const file = join(dir, 'settings.db')
  let db = new DatabaseSync(file)
  try {
    const store = createDialogueStore(db)
    assert.ok(store.count() >= 435)
    assert.ok(store.list('LIKE').length >= 100)
    const first = store.list('LIKE')[0]
    store.setEnabled(first.id, false)
    store.addCustom({id: 'custom_001', category: 'LIKE', subIntent: 'sapa', template: 'Kak {name}, warung senang kamu mampir!', weight: 30})
    const expectedCount = store.count()
    db.close()
    db = new DatabaseSync(file)
    const reopened = createDialogueStore(db)
    assert.equal(reopened.count(), expectedCount)
    assert.equal(reopened.list('LIKE').find(x => x.id === first.id)?.enabled, false)
    assert.ok(reopened.list('LIKE').some(x => x.id === 'custom_001'))
  } finally {
    db.close()
    unlinkSync(file)
    rmdirSync(dir)
  }
})

test('V5: drama Corgi Lapar lama dinonaktifkan hanya untuk seed, tanpa mengubah custom operator', () => {
  const db = new DatabaseSync(':memory:')
  try {
    createDialogueStore(db)
    const insert = db.prepare(`INSERT INTO dialogue_entries
      (game_id,id,category,sub_intent,speaker,tone,room_band,template,weight,cooldown_sec,enabled,source)
      VALUES ('warung-bakso',?,'DRAMA_EVENT',?,'chef','comedy','any',?,10,45,1,?)`)
    insert.run('drama_event_hungry_corgi_open_legacy','hungry_corgi_open','Corgi mampir mengintip mangkuk bakso!','seed')
    insert.run('operator_corgi_custom','hungry_corgi_open','Corgi lagi lapar {name}!','custom')

    const reopened = createDialogueStore(db)
    assert.equal(reopened.list('DRAMA_EVENT').find(entry => entry.id === 'drama_event_hungry_corgi_open_legacy')?.enabled, false)
    assert.equal(reopened.list('DRAMA_EVENT').find(entry => entry.id === 'operator_corgi_custom')?.enabled, true)
  } finally { db.close() }
})

test('V5: ucapan Sultan pindah dari drama ke micro-challenge dan seed drama lama dipensiunkan', () => {
  const retired = [
    'Mantap, rebutan takhta Sultan dimulai di warung.',
    'Wuih, cerita rebutan takhta Sultan selesai dulu.'
  ]
  assert.equal(seedDialogueEntries.some(entry => entry.category === 'DRAMA_EVENT' && entry.subIntent.startsWith('sultan_rivalry_')), false)
  assert.ok(seedDialogueEntries.some(entry => entry.category === 'MICRO_CHALLENGE' && entry.subIntent === 'sultan_open' && entry.template === retired[0]))
  assert.ok(seedDialogueEntries.some(entry => entry.category === 'MICRO_CHALLENGE' && entry.subIntent === 'sultan_expired' && entry.template === retired[1]))
  assert.equal(expandDialogueVariety(seedDialogueEntries).some(entry => entry.category === 'DRAMA_EVENT' && entry.subIntent.startsWith('sultan_rivalry_')), false)

  const db = new DatabaseSync(':memory:')
  try {
    createDialogueStore(db)
    const insert = db.prepare(`INSERT INTO dialogue_entries
      (game_id,id,category,sub_intent,speaker,tone,room_band,template,weight,cooldown_sec,enabled,source)
      VALUES ('warung-bakso',?,'DRAMA_EVENT',?,'chef','hype','any',?,10,45,1,?)`)
    insert.run('legacy_sultan_open', 'sultan_rivalry_open', retired[0], 'seed')
    insert.run('legacy_sultan_ending', 'sultan_rivalry_ending', retired[1], 'seed')
    insert.run('operator_sultan_custom', 'sultan_rivalry_open', retired[0], 'custom')

    const reopened = createDialogueStore(db)
    const rows = reopened.list('DRAMA_EVENT')
    for (const id of ['legacy_sultan_open', 'legacy_sultan_ending']) {
      assert.equal(rows.find(entry => entry.id === id)?.enabled, false)
    }
    assert.equal(rows.find(entry => entry.id === 'operator_sultan_custom')?.enabled, true)
    assert.equal(reopened.list('MICRO_CHALLENGE').find(entry => entry.template === retired[0])?.enabled, true)
    assert.equal(reopened.list('MICRO_CHALLENGE').find(entry => entry.template === retired[1])?.enabled, true)
  } finally { db.close() }
})

test('R1: intent CTA gift/follow/free tersimpan dan terbaca ulang dari SQLite', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const ctas = store.list('SOFT_CTA')
    assert.ok(ctas.some(entry => entry.ctaIntent === 'gift'))
    assert.ok(ctas.some(entry => entry.ctaIntent === 'follow'))
    assert.ok(ctas.some(entry => entry.ctaIntent === 'free'))
    const engine = createDialogueEngine(store, {random: () => 0})
    assert.equal(engine.next('SOFT_CTA', {name:'Rani'}, 'normal', undefined, 78, 'gift')?.ctaIntent, 'gift')
    engine.reset()
    assert.equal(engine.next('SOFT_CTA', {name:'Rani'}, 'normal', undefined, 78, 'follow')?.ctaIntent, 'follow')
  } finally { db.close() }
})

test('CTA gift memiliki banyak susunan berbeda dan tidak mengulang teks berdekatan',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const gift=store.list('SOFT_CTA').filter(entry=>entry.enabled && entry.ctaIntent==='gift')
    assert.ok(gift.length>=13)
    assert.ok(new Set(gift.map(entry=>entry.template.split(' ').slice(0,3).join(' '))).size>=7)
    const engine=createDialogueEngine(store,{random:()=>0.4})
    const spoken=Array.from({length:6},()=>engine.next('SOFT_CTA',{name:'Rani',orders:3},'normal','warm',78,'gift')?.text)
    assert.ok(spoken.every(Boolean))
    assert.equal(new Set(spoken).size,spoken.length)
  } finally {db.close()}
})

test('dialog tidak berulang setelah seluruh kandidat sesi habis',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso' AND category='LIKE'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso' AND category='LIKE'").run()
    store.addCustom({id:'once_a',category:'LIKE',subIntent:'a',template:'Koki menyapa teman pertama!',weight:10})
    store.addCustom({id:'once_b',category:'LIKE',subIntent:'b',template:'Koki menyapa teman kedua!',weight:10})
    const engine=createDialogueEngine(store,{random:()=>0})
    const first=engine.next('LIKE')
    const second=engine.next('LIKE')
    const exhausted=engine.next('LIKE')
    assert.ok(first)
    assert.ok(second)
    assert.notEqual(first.text,second.text)
    assert.equal(exhausted,null)
  }finally{db.close()}
})

test('teks template duplikat lintas kategori hanya dapat dipilih sekali per sesi',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    for(const category of ['LIKE','FOLLOW'] as const){
      db.prepare('UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND category=?').run('warung-bakso',category)
      db.prepare('UPDATE dialogue_fragments SET enabled=0 WHERE game_id=? AND category=?').run('warung-bakso',category)
    }
    store.addCustom({id:'same_like',category:'LIKE',subIntent:'same',template:'Kalimat ini hanya boleh sekali!',weight:10})
    store.addCustom({id:'same_follow',category:'FOLLOW',subIntent:'same',template:'Kalimat ini hanya boleh sekali!',weight:10})
    const engine=createDialogueEngine(store,{random:()=>0})
    assert.equal(engine.next('LIKE')?.text,'Kalimat ini hanya boleh sekali!')
    assert.equal(engine.next('FOLLOW'),null)
    engine.reset()
    assert.equal(engine.next('FOLLOW')?.text,'Kalimat ini hanya boleh sekali!')
  }finally{db.close()}
})

test('reservasi yang ditolak sebelum notice tidak menghabiskan kalimat',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso' AND category='JOIN'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso' AND category='JOIN'").run()
    store.addCustom({id:'reserve_one',category:'JOIN',subIntent:'one',template:'Kalimat masih tersedia setelah ditolak.',weight:10})
    const engine=createDialogueEngine(store,{random:()=>0})
    const reservation=engine.reserve('JOIN')
    assert.ok(reservation)
    assert.equal(engine.next('JOIN')?.text,reservation.result.text)
    assert.equal(reservation.commit(),false)
    assert.equal(engine.next('JOIN'),null)
  }finally{db.close()}
})

test('balasan duet yang sama dengan kalimat Koki tidak diucapkan dua kali',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso' AND category='JOIN'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso' AND category='JOIN'").run()
    store.addCustom({id:'same_duet',category:'JOIN',subIntent:'same',template:'Selamat datang, Rani!',replyTemplate:'Selamat datang, Rani!',weight:10})
    const result=createDialogueEngine(store,{random:()=>0}).next('JOIN')
    assert.equal(result?.text,'Selamat datang, Rani!')
    assert.equal(result?.reply,undefined)
  }finally{db.close()}
})

test('R1: repairIntent membaca isi template seed SOFT_CTA lama tanpa menimpa teks operator', () => {
  const db = new DatabaseSync(':memory:')
  try {
    createDialogueStore(db)
    const legacyText = 'Bila suka warung, kalau berkenan, kirim gift ya!'
    db.prepare("UPDATE dialogue_entries SET template=?, cta_intent='follow' WHERE game_id='warung-bakso' AND id='soft_cta_004' AND source='seed'").run(legacyText)
    const reopened = createDialogueStore(db)
    const entry = reopened.list('SOFT_CTA').find(item => item.id === 'soft_cta_004')
    assert.equal(entry?.template, legacyText)
    assert.equal(entry?.ctaIntent, 'gift')
  } finally { db.close() }
})

test('V5: ORDER_ACTIVE dan ORDER_ONE memiliki minimal 9 variasi template unik', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    for (const category of ['ORDER_ACTIVE', 'ORDER_ONE'] as const) {
      const entries = store.list(category)
      assert.ok(entries.length >= 9, `${category}: hanya ${entries.length} template`)
      assert.equal(new Set(entries.map(item => item.template)).size, entries.length)
    }
  } finally { db.close() }
})

test('V5 Fase 1: 50 ucapan tiap kategori ramai minimal 90% unik, aman, dan maksimal 78 karakter', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const engine = createDialogueEngine(store, {random: () => 0.37})
    for (const category of ['LIKE', 'SERVE', 'GIFT_SMALL'] as const) {
      engine.reset()
      const lines: string[] = []
      for (let i = 0; i < 50; i++) {
        const result = engine.next(category, {name: 'Rani', count: 3, gift: 'Mawar', menu: 'Bakso pedas'})
        assert.ok(result, `${category} panggilan ${i}`)
        assert.ok(result.text.length <= 78, result.text)
        assert.ok(!/(?:pelit|wajib\s+gift|transfer\s+uang)/i.test(result.text))
        assert.notEqual(result.text, lines.at(-1))
        lines.push(result.text)
      }
      assert.ok(new Set(lines).size >= 45, `${category}: ${new Set(lines).size}/50 unik`)
    }
  } finally { db.close() }
})

test('V5 Fase 1: input tidak aman ditolak, nama dibatasi, dan entri nonaktif tidak terpilih', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    assert.throws(() => store.addCustom({id: 'unsafe', category: 'LIKE', subIntent: 'x', template: 'Kalau tidak gift live ditutup', weight: 10}))
    assert.throws(() => store.addCustom({id: 'long', category: 'LIKE', subIntent: 'x', template: 'x'.repeat(79), weight: 10}))
    assert.throws(() => store.addCustom({id: 'bad', category: 'LIKE', subIntent: 'x', template: 'Halo {secret}', weight: 10}))
    const only = store.list('FOLLOW')[0]
    for (const entry of store.list('FOLLOW')) store.setEnabled(entry.id, entry.id === only.id)
    const engine = createDialogueEngine(store, {random: () => 0})
    const result = engine.next('FOLLOW', {name: '<script>NamaPanjangSekali</script>'})
    assert.equal(result?.entryId, only.id)
    assert.ok(result && result.text.length <= 78)
    assert.doesNotMatch(result!.text, /[<>]/)
  } finally { db.close() }
})

test('V5 Fase 1: kata blokir operator dan nilai slot panjang tidak bocor ke ucapan', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const engine = createDialogueEngine(store, {random: () => 0.51, blocked: ['lampu']})
    const result = engine.next('FOLLOW', {name: 'NamaPelangganSangatPanjang<script>'})
    assert.ok(result)
    assert.ok(result.text.length <= 78)
    assert.doesNotMatch(result.text, /lampu|script|[<>]/i)
    assert.equal(store.setEnabled('tidak_ada', false), false)
  } finally { db.close() }
})
