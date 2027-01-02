import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {curatedGiftMenu} from '../packages/game-sdk/gift-catalog.ts'
import {V3_GIFTS} from '../games/warung-bakso/gifts.ts'
import {resolveGameWorkspaceKind, buildGameMenuEntries} from '../apps/dashboard/games/registry-meta.ts'
import {
  advanceGiftCursor,
  createGiftSequenceRunner,
  markGiftTested,
  resolveUnifiedCommand,
  type GiftSequenceProgress
} from '../apps/dashboard/components/gift-sequence.ts'
import {pickRandomGift, simulate} from '../apps/dashboard/simulator.ts'
import {hasOrderQuantity, isBaksoOrder, parseVariant} from '../games/warung-bakso/phrases.ts'

test('Dashboard multi-game registry memetakan warung-bakso/panjat-pinang ke workspace khusus dan gameId baru ke generic permanen', () => {
  assert.equal(resolveGameWorkspaceKind('warung-bakso'), 'warung-bakso')
  assert.equal(resolveGameWorkspaceKind('panjat-pinang'), 'panjat-pinang')
  assert.equal(resolveGameWorkspaceKind('balap-karung'), 'generic')
  assert.equal(resolveGameWorkspaceKind('__slot-game-baru__'), 'empty')

  const entries = buildGameMenuEntries([
    {gameId: 'warung-bakso', title: 'Warung Bakso Nusantara'},
    {gameId: 'balap-karung', title: 'Balap Karung 17-an'}
  ])
  assert.equal(entries.length, 2)
  assert.equal(entries[0].gameId, 'warung-bakso')
  assert.equal(entries[0].kind, 'warung-bakso')
  assert.equal(entries[1].gameId, 'balap-karung')
  assert.equal(entries[1].kind, 'generic')
})

test('Panel gift Interaksi penonton mempertahankan Daftar 6 Gift Berurutan tanpa tes 13 animasi', () => {
  const source = readFileSync('apps/dashboard/games/warung-bakso/workspace.tsx', 'utf8')
  assert.match(source, /<GiftSequencePanel\b/, 'Daftar 6 Gift Berurutan tetap tersedia')
  assert.doesNotMatch(source, /Tes Cepat 13 Animasi 3D Warung Bakso|V3_GIFTS\.map\(g => \(/, 'tombol tes manual animasi 3D di tab Interaksi penonton dihapus')
})

test('Panel Interaksi Warung Bakso menyediakan tombol Bakso untuk satu order biasa', () => {
  const source = readFileSync('apps/dashboard/games/warung-bakso/workspace.tsx', 'utf8')
  assert.match(source, /Bakso 🍜/, 'tombol harus terlihat terpisah dari Pedas, Jumbo, dan 10 pesanan')
  assert.match(source, /simulate\('COMMENT',\s*name,\s*'bakso'\)/, 'satu klik mengirim satu komentar order bakso biasa atas nama terpilih')
  const event = simulate('COMMENT', 'Budi', 'bakso')
  assert.equal(event.type, 'COMMENT')
  assert.equal(event.data.message, 'bakso')
  assert.equal(isBaksoOrder(event.data.message), true)
  assert.equal(parseVariant(event.data.message), undefined, 'order Bakso tombol ini harus varian biasa')
  assert.equal(hasOrderQuantity(event.data.message), false, 'Bakso tanpa angka bukan order kuantitas eksplisit')
  const srs = readFileSync('docs/srs/warung-bakso/27-bakso.md', 'utf8')
  for (const section of ['## Aksi klik dan hasil', '## Animasi dan visual', '## Dialog database', '## Syarat pemicu dan pembatasan', '## Kriteria penerimaan']) {
    assert.ok(srs.includes(section), `SRS tombol Bakso harus menjelaskan ${section}`)
  }
})

test('Panel Interaksi Panjat Pinang menyediakan aksi cepat KAPUR sebagai komentar simulator', () => {
  const source = readFileSync('apps/dashboard/games/panjat-pinang/workspace.tsx', 'utf8')
  assert.match(source, /simulate\('COMMENT',\s*name\.trim\(\),\s*'KAPUR'\)/, 'tombol Kapur harus mengirim komentar KAPUR melalui alur simulator')
  assert.match(source, /Perintah \(PINANG \/ NAIK \/ LICIN \/ KAPUR/, 'petunjuk perintah harus menyebut KAPUR')
})

test('hanya Dashboard Panjat Pinang menawarkan kontrol overflow Hype', () => {
  const warung = readFileSync('apps/dashboard/settings.tsx', 'utf8')
  const panjat = readFileSync('apps/dashboard/games/panjat-pinang/workspace.tsx', 'utf8')
  assert.doesNotMatch(warung, /hypeOverflowCap|Batas Overflow Hype/)
  assert.match(panjat, /1 Ledakan per Aksi · Tanpa Overflow/)
})

test('Daftar 6 Gift tampil sebagai daftar vertikal dengan nama animasi dan nilai koin', () => {
  const source = readFileSync('apps/dashboard/components/gift-sequence-panel.tsx', 'utf8')
  assert.match(source, /Animasi yang dipakai:/)
  assert.match(source, /<ol className="gift-sequence-list">/)
  assert.match(source, /<li key=\{g\.key\}>/)
  assert.doesNotMatch(source, /<div className="gift-grid">/)
})

test('createGiftSequenceRunner mengirim seluruh 13 gift secara berurutan tanpa duplikasi dan berhenti aman saat stop()', async () => {
  const sent: string[] = []
  const updates: GiftSequenceProgress[] = []

  const runner = createGiftSequenceRunner({
    items: V3_GIFTS.map(g => ({key: g.key, label: g.label})),
    intervalMs: 5,
    onSend: async item => {
      sent.push(item.key)
    },
    onProgress: state => {
      updates.push({...state})
    }
  })

  await runner.start()
  assert.equal(sent.length, 13, 'harus mengirim seluruh 13 gift secara berurutan')
  assert.deepEqual(sent, V3_GIFTS.map(g => g.key), 'urutan harus persis sama dengan katalog V3_GIFTS')
  assert.equal(runner.isRunning(), false)
  assert.equal(updates.at(-1)?.running, false)

  // Penghentian di tengah jalan (stop) harus segera membatalkan sisa antrean
  const partial: string[] = []
  const runner2 = createGiftSequenceRunner({
    items: V3_GIFTS.map(g => ({key: g.key, label: g.label})),
    intervalMs: 40,
    onSend: async item => {
      partial.push(item.key)
      if (partial.length === 2) runner2.stop()
    },
    onProgress: () => {}
  })
  await runner2.start()
  assert.equal(partial.length, 2, 'stop() harus menghentikan urutan setelah item ke-2')
  assert.equal(runner2.isRunning(), false)
})


test('pickRandomGift mengembalikan salah satu dari 6-Tier curatedGiftMenu dan menghindari duplikasi beruntun', () => {
  const validKeys = new Set<string>(curatedGiftMenu().map(g => g.key))
  let prev = 'rose'
  for (let i = 0; i < 30; i++) {
    const next = pickRandomGift(prev)
    assert.ok(validKeys.has(next), `gift acak harus valid: ${next}`)
    assert.notEqual(next, prev, 'pickRandomGift harus menghindari duplikasi beruntun dengan excludeKey')
    prev = next
  }
})

test('Layout Dashboard diperluas ke kiri dengan Sidebar Menu (.sidebar-nav) 3 kolom', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  assert.match(css, /\.sidebar-nav\{/, 'CSS wajib memiliki gaya .sidebar-nav di sisi kiri')
  assert.match(css, /min\(13[0-9]{2}px|min\(14[0-9]{2}px/, 'lebar container utama harus diperluas >= 1300px untuk layout 3 kolom')
})


test('resolveUnifiedCommand membedakan perintah gift (#1-#13, /gift, nama, ID TikTok), interaksi sosial lama (/like..), dan komentar', () => {
  const catalog = V3_GIFTS.map(g => ({
    key: g.key, icon: g.icon, label: g.label, triggerName: g.marqueeGift, fxShort: g.fxShort, estimateCoins: g.estimateCoins,
    ids: [g.simulatorId, ...('ids' in g ? g.ids : [])]
  }))

  assert.deepEqual(resolveUnifiedCommand('#1', catalog), {kind: 'gift', giftKey: 'lightning'})
  assert.deepEqual(resolveUnifiedCommand('#13', catalog), {kind: 'gift', giftKey: 'galaxy'})
  assert.deepEqual(resolveUnifiedCommand('/gift corgi', catalog), {kind: 'gift', giftKey: 'corgi'})
  assert.deepEqual(resolveUnifiedCommand('galaxy', catalog), {kind: 'gift', giftKey: 'galaxy'})
  assert.deepEqual(resolveUnifiedCommand('5827', catalog), {kind: 'gift', giftKey: 'snow'})
  assert.deepEqual(resolveUnifiedCommand('11046', catalog), {kind: 'gift', giftKey: 'galaxy'})
  assert.deepEqual(resolveUnifiedCommand('/like', catalog), {kind: 'social', action: 'LIKE'})
  assert.deepEqual(resolveUnifiedCommand('/follow', catalog), {kind: 'social', action: 'FOLLOW'})
  assert.deepEqual(resolveUnifiedCommand('/share', catalog), {kind: 'social', action: 'SHARE'})
  assert.deepEqual(resolveUnifiedCommand('/join', catalog), {kind: 'social', action: 'JOIN'})
  assert.deepEqual(resolveUnifiedCommand('/burst', catalog), {kind: 'burst'})
  assert.deepEqual(resolveUnifiedCommand('bakso pedas', catalog), {kind: 'comment', text: 'bakso pedas'})
  assert.deepEqual(resolveUnifiedCommand('bakso 1', catalog), {kind: 'comment', text: 'bakso 1'})
  assert.deepEqual(resolveUnifiedCommand('joget', catalog), {kind: 'comment', text: 'joget'})
})

test('advanceGiftCursor & markGiftTested memajukan urutan gift secara deterministik 1->13 (bukan acak)', () => {
  let idx = 0
  let tested = new Set<string>()
  for (let step = 0; step < 13; step++) {
    assert.equal(idx, step)
    tested = markGiftTested(tested, V3_GIFTS[idx].key)
    idx = advanceGiftCursor(idx, V3_GIFTS.length)
  }
  assert.equal(idx, 0, 'setelah #13 harus kembali rapi ke #01 (indeks 0)')
  assert.equal(tested.size, 13, 'seluruh 13 animasi gift harus tercatat sudah dicoba')
})

test('CSS Dashboard menerapkan zero-scroll 100dvh di desktop >= 1120px', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  assert.match(css, /@media\(min-width:1120px\)\{[^}]*height:100dvh;overflow:hidden/, 'desktop >= 1120px wajib zero-scroll 100dvh')
})


test('CSS Dashboard melindungi checkbox di dalam .settings agar tidak terkena width:100% dari selektor input generik', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  assert.match(css, /\.settings input:not\(\[type=checkbox\]\)/, '.settings input wajib mengecualikan checkbox')
  assert.match(css, /\.settings input\[type=checkbox\]\{[^}]*width:17px;height:17px/, 'checkbox di .settings wajib memiliki ukuran eksplisit 17x17px')
})

test('Dashboard S26: urutan tab menempatkan Siaran LIVE di nomor 2 dan index.tsx tetap termodularisasi sekitar 900 baris', () => {
  const idx = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const orderedTabs = [
    '1. Koneksi &amp; Link',
    '2. Siaran LIVE',
    '3. Gameplay',
    '4. Dialog &amp; Reaksi',
    '5. Audio &amp; Cuaca',
    '6. Simulator &amp; Pantau',
  ].map((label) => idx.indexOf(label))
  assert.ok(orderedTabs.every((position) => position >= 0), 'Sidebar wajib menampilkan semua tab dengan nomor yang diperbarui')
  assert.deepEqual(orderedTabs, [...orderedTabs].sort((a, b) => a - b), 'Urutan sidebar wajib menempatkan Siaran LIVE sebagai tab 2')
  assert.ok(idx.includes('Aturan Gameplay (tanpa reset)'), 'Judul kartu Gameplay wajib seragam: Aturan Gameplay (tanpa reset)')
  assert.ok(!idx.includes('Aturan Live Panjat Pinang'), 'Tidak boleh ada judul kartu gameplay khusus 1 game yang berbeda')
  const lineCount = idx.split(/\r?\n/).length
  assert.ok(lineCount < 910, `apps/dashboard/index.tsx wajib < 910 baris setelah modularisasi, aktual: ${lineCount}`)
})

test('S19.8 UI membolehkan edit jadwal saat status belum siap, tapi membedakan Unknown dan antre LIVE', () => {
  const idx = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const panel = readFileSync('apps/dashboard/components/live-studio-panel.tsx', 'utf8')
  assert.match(idx, /studioStatus\?\.label === 'live' \? 'LIVE' : cycleActive \? 'LOOP' : studioStatus\?\.label === 'offline' \? 'OFF' : 'CEK'/)
  assert.match(panel, /cycleStatus\?\.phase === 'waiting_offline'/)
  assert.match(panel, /Antrekan setelah LIVE berakhir/)
  assert.doesNotMatch(panel, /studioStatus\?\.label === 'live' \|\| studioStatus\?\.label === 'paused' \|\| studioStatus\?\.label === 'unknown'\)\)/)
})

test('Tab 3 Gameplay Warung Bakso menyatukan kontrol tanpa kartu Modul 8 terpisah', async () => {
  const {readLive} = await import('../apps/dashboard/config.ts')
  const ws = readFileSync('apps/dashboard/games/warung-bakso/workspace.tsx', 'utf8')
  const settings = readFileSync('apps/dashboard/settings.tsx', 'utf8')
  assert.ok(!ws.includes('Modul 8'), 'workspace Warung Bakso tidak boleh lagi memuat kartu terpisah Modul 8')
  assert.match(settings, /name="autoTimeoutMode"/, 'LiveRulesPanel wajib memuat dropdown autoTimeoutMode')
  assert.match(settings, /name="menuStyle"/, 'LiveRulesPanel wajib memuat dropdown menuStyle')
  assert.match(settings, /name="dashAnimationMode"/, 'LiveRulesPanel wajib memuat dropdown gaya pose kabur')
  assert.match(settings, /name="eatDurationSec"/, 'LiveRulesPanel wajib memuat durasi makan')
  assert.match(settings, /name="serveIntervalSec"/, 'LiveRulesPanel wajib memuat jeda antar penyajian')
  assert.match(settings, /name="nonFollowerOrderLimit"/, 'LiveRulesPanel wajib memuat mode jatah order non-follower')
  assert.match(settings, /Prioritas layanan tetap terpisah/, 'prioritas follower tidak digabung dengan syarat order')
  assert.match(settings, /name="microChallengesEnabled"/, 'LiveRulesPanel wajib memuat sakelar tantangan mandiri')
  assert.match(settings, /name="microChallengeIntervalSec"/, 'LiveRulesPanel wajib memuat jeda minimum tantangan')
  const fd = new FormData()
  fd.set('cooldown', '30')
  fd.set('serveIntervalSec', '12')
  fd.set('npcCount', '1')
  fd.set('maxBowls', '3')
  fd.set('autoCleanSec', '5')
  fd.set('autoTimeoutMode', 'STRICT_PAY')
  fd.set('menuStyle', 'ticker-compact')
  fd.set('queueS08', 'on')
  fd.set('dashAnimationMode', 'SLIP_FALL')
  fd.set('eatDurationSec', '27')
  fd.set('nonFollowerOrderLimit', '0')
  fd.set('microChallengesEnabled', 'off')
  const rules = readLive(fd)
  assert.equal(rules?.autoTimeoutMode, 'STRICT_PAY')
  assert.equal(rules?.menuStyle, 'ticker-compact')
  assert.equal(rules?.dashAnimationMode, 'SLIP_FALL')
  assert.equal(rules?.dashAnimsEnabled, true)
  assert.equal(rules?.eatDurationSec, 27)
  assert.equal(rules?.serveIntervalSec, 12)
  assert.equal(rules?.nonFollowerOrderLimit, 0)
  assert.equal(rules?.microChallengesEnabled, false)
  assert.equal(rules?.microChallengeIntervalSec, 120)
  fd.delete('dashAnimationMode')
  fd.delete('eatDurationSec')
  fd.delete('microChallengesEnabled')
  assert.equal(readLive(fd)?.dashAnimationMode, 'off', 'checkbox lama yang tak terkirim berarti animasi mati')
  assert.equal(readLive(fd)?.dashAnimsEnabled, false)
  assert.equal(readLive(fd)?.eatDurationSec, 15)
  fd.set('dashAnimsEnabled','on')
  assert.equal(readLive(fd)?.dashAnimationMode,'random','checkbox lama aktif tetap dimigrasikan ke mode random')
  fd.delete('dashAnimsEnabled')
  fd.set('queueS08', 'off')
  assert.equal(readLive(fd)?.eatDurationSec, 5, 'default durasi saat S08 mati adalah 5 detik')
  fd.set('queueS08', 'on')
  assert.equal(readLive(fd)?.microChallengesEnabled, true, 'sakelar tantangan bawaan tetap aktif')
  fd.set('microChallengesEnabled', 'on')
  fd.set('microChallengeIntervalSec', '600')
  assert.equal(readLive(fd)?.microChallengesEnabled, true)
  assert.equal(readLive(fd)?.microChallengeIntervalSec, 600)
  fd.set('microChallengeIntervalSec', '59')
  assert.equal(readLive(fd), null, 'interval di bawah batas harus ditolak')
  fd.set('microChallengeIntervalSec', '120')
  fd.set('serveIntervalSec', '121')
  assert.equal(readLive(fd), null, 'jeda antar penyajian di luar batas ditolak')
  fd.set('serveIntervalSec', '12')
  fd.set('eatDurationSec', '61')
  assert.equal(readLive(fd), null, 'durasi makan di atas batas harus ditolak')
  fd.set('eatDurationSec', '20')
  fd.set('dashAnimationMode', 'UNKNOWN_POSE')
  assert.equal(readLive(fd), null, 'gaya pose tidak dikenal harus ditolak')
  fd.set('dashAnimationMode', 'random')
  fd.set('nonFollowerOrderLimit', 'unlimited')
  assert.equal(readLive(fd)?.nonFollowerOrderLimit, 'unlimited')
  fd.set('nonFollowerOrderLimit', '1')
  assert.equal(readLive(fd), null, 'batas order selain opsi yang ditentukan harus ditolak')
})

test('Gameplay Warung Bakso tidak menampilkan panel impor bank S.A.N.J.U.N.G.', () => {
  const ws = readFileSync('apps/dashboard/games/warung-bakso/workspace.tsx', 'utf8')
  const sanjung = readFileSync('apps/dashboard/games/warung-bakso/sanjung-panel.tsx', 'utf8')
  assert.doesNotMatch(ws, /SanjungImportPanel/, 'tab Gameplay tidak boleh merender panel impor bank')
  assert.match(sanjung, /<SanjungBankIo[^>]*hideImporter/, 'tab Dialog & Reaksi hanya mengelola bank, tanpa UI impor')
})

test('S30-06B: Sidebar Dashboard paritas penuh lintas game tanpa tombol 4. Sesi Istirahat terpisah', () => {
  const indexSrc = readFileSync('apps/dashboard/index.tsx', 'utf8')
  assert.doesNotMatch(indexSrc, /4\. Sesi Istirahat/, 'Sesi Istirahat harus menyatu di dalam 3. Gameplay Panjat Pinang, bukan tombol sidebar terpisah')
  assert.doesNotMatch(indexSrc, /setTab\('break'\)/, 'state tab break terpisah tidak boleh ada di index.tsx')
})

test('S28/S31-02: Tab 6. Simulator & Pantau kedua game menyediakan tombol sosial universal termasuk Gabung (JOIN)', () => {
  const wb = readFileSync('apps/dashboard/games/warung-bakso/workspace.tsx', 'utf8')
  const pp = readFileSync('apps/dashboard/games/panjat-pinang/workspace.tsx', 'utf8')
  assert.match(wb, /\['JOIN',\s*'Gabung'\]/, 'Warung Bakso Simulator wajib menyediakan tombol Gabung (JOIN)')
  assert.match(pp, /simulate\('JOIN',[^)]*\).*Gabung/s, 'Panjat Pinang Simulator wajib menyediakan tombol Gabung (JOIN)')
  assert.match(pp, /simulate\('LIKE',/, 'Panjat Pinang Simulator wajib menyediakan tombol Like')
  assert.match(pp, /simulate\('FOLLOW',/, 'Panjat Pinang Simulator wajib menyediakan tombol Follow')
  assert.match(pp, /simulate\('SHARE',/, 'Panjat Pinang Simulator wajib menyediakan tombol Share')
  const gen = readFileSync('apps/dashboard/games/generic-workspace.tsx', 'utf8')
  assert.match(wb, /simulateLike\(name,\s*1\)/, 'Warung Bakso Simulator wajib menyediakan tombol Suka ×1 (count: 1)')
  assert.match(pp, /simulateLike\(name\.trim\(\),\s*1\)/, 'Panjat Pinang Simulator wajib menyediakan tombol Like +1 (count: 1)')
  assert.match(gen, /simulateLike\(name,\s*1\)/, 'GenericGameWorkspace wajib menyediakan tombol Suka ×1 (count: 1)')
})

test('SIM-LIKE-1: simulateLike(name, 1) menghasilkan tepat 1 like, sedangkan simulate(LIKE) tetap 100', async () => {
  const {simulate, simulateLike} = await import('../apps/dashboard/simulator.ts')
  const one = simulateLike('Budi', 1)
  assert.equal(one.type, 'LIKE')
  assert.equal(one.data.count, 1)
  assert.equal(one.user.username, 'Budi')
  const hundred = simulate('LIKE', 'Budi')
  assert.equal(hundred.type, 'LIKE')
  assert.equal((hundred.data as {count?: number}).count, 100)
})

test('PP-LIVE-TUNING UI: Tab 3 Gameplay Panjat Pinang menyediakan 6 input tuning Like & Komentar + Preset Cepat', () => {
  const pp = readFileSync('apps/dashboard/games/panjat-pinang/workspace.tsx', 'utf8')
  for (const field of ['chatUpHeightM', 'chatDownHeightM', 'chatDownOilPct', 'likeBatchSize', 'likeSupporterBoostM', 'likeSelfBoostM']) {
    assert.match(pp, new RegExp(`name="${field}"`), `form Aturan Gameplay Panjat Pinang wajib memuat input ${field}`)
  }
})

test('S30-06/GUIDE: Tab global Panduan Fitur hadir lintas game dengan 4 sub-tab horizontal & bebas inline style Light Mode', () => {
  const index = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const panel = readFileSync('apps/dashboard/components/feature-guide-panel.tsx', 'utf8')
  const data = readFileSync('apps/dashboard/components/feature-guide-data.ts', 'utf8')
  assert.match(index, /<FeatureGuideTab\b/, 'Sidebar global wajib menampilkan FeatureGuideTab')
  assert.match(index, /<FeatureGuidePanel\b/, 'Dashboard wajib merender FeatureGuidePanel')
  assert.match(panel, /className="panel-subtabs"/, 'Panduan Fitur wajib memakai standar .panel-subtabs S30-06')
  assert.match(panel, /Perintah Chat/, 'Sub-tab Perintah Chat wajib ada')
  assert.match(panel, /Fitur Otomatis/, 'Sub-tab Fitur Otomatis wajib ada')
  assert.match(panel, /Daftar Gift/, 'Sub-tab Daftar Gift wajib ada')
  assert.match(panel, /Kamus Log/, 'Sub-tab Kamus Log wajib ada')
  assert.doesNotMatch(panel, /style=\{\{[^}]*background\s*:\s*['"]#f/i, 'Dilarang inline style background warna terang')
  assert.match(data, /'warung-bakso'/, 'Data panduan wajib mencakup warung-bakso')
  assert.match(data, /'panjat-pinang'/, 'Data panduan wajib mencakup panjat-pinang')
  assert.match(data, /NIGHT_CONTEXT/, 'Kamus log wajib menjelaskan NIGHT_CONTEXT')
})

test('S33-UI: Tab 2. Siaran LIVE menyediakan sub-tab Portal Switcher & banner sidebar menyediakan tombol Pindah Mulus (Portal)', () => {
  const index = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const panel = readFileSync('apps/dashboard/components/portal-switcher-panel.tsx', 'utf8')
  assert.match(index, /<PortalSwitcherPanel\b/, 'Dashboard wajib merender PortalSwitcherPanel di tab Siaran LIVE')
  assert.match(index, /Pindah Mulus \(Portal\)/, 'Banner konfirmasi sidebar wajib menyediakan tombol Pindah Mulus (Portal)')
  assert.match(index, /portal\/trigger/, 'Tombol Pindah Mulus wajib memanggil endpoint portal/trigger')
  assert.match(panel, /\/api\/portal\/status|portal\/status/, 'PortalSwitcherPanel wajib memuat status portal')
  assert.match(panel, /portal\/config/, 'PortalSwitcherPanel wajib menyimpan config portal')
  assert.match(panel, /portal\/trigger/, 'PortalSwitcherPanel wajib menyediakan tombol uji pindah portal')
  assert.match(panel, /portal\/cancel/, 'PortalSwitcherPanel wajib menyediakan tombol batalkan countdown')
  assert.match(panel, /cabai|donat|kacamata|corgi/, 'PortalSwitcherPanel wajib memperingatkan gift Signature Bypass')
  assert.doesNotMatch(panel, /style=\{\{[^}]*background\s*:\s*['"]#f/i, 'Dilarang inline style background warna terang')
})
