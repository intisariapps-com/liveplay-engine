import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {resolveBoardMessage} from '../apps/renderer-warung-bakso/board.ts'
import {
  createHud,
  formatMenuStatus,
  formatQueueRows,
  formatRankRows,
  pickCallHint,
  pickIdleTip,
  resolveChefBubble,
  resolveChefSpeech,
  resolveCookPill,
  queueCardView,
  resolveSpotlight,
  type ChefSpeech
} from '../apps/renderer-warung-bakso/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

function snap(
  status: Snapshot['status'],
  customers: NonNullable<Snapshot['state']>['customers'] = [],
  extra: Partial<NonNullable<Snapshot['state']>> = {}
): Snapshot {
  return {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 's1',
    seq: 1,
    status,
    state: {
      customers,
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0},
      ...extra
    }
  }
}

test('S13 formatMenuStatus membedakan running, paused, ready dan putus koneksi', () => {
  assert.equal(formatMenuStatus(snap('running'), true), 'Bakso · ketik BAKSO')
  assert.equal(formatMenuStatus(snap('paused'), true), 'Sesi dijeda')
  assert.equal(formatMenuStatus(snap('ready'), true), 'Menunggu mulai')
  assert.equal(formatMenuStatus(snap('running'), false), 'Koneksi terputus')
})

test('WB-VIP-SEAT-1COIN kartu antrean tetap punya judul dan keadaan kosong saat tak ada yang menunggu',()=>{
  assert.deepEqual(queueCardView([]),{title:'📋 Antre (0)',rows:[],emptyText:'Belum ada antrean'})
  const active=queueCardView([{id:'u1',username:'Budi',phase:'WAITING'}])
  assert.equal(active.title,'📋 Antre (1)')
  assert.equal(active.rows[0]?.name,'Budi')
  assert.equal(active.emptyText,null)
})

test('S13 kartu antrean dan Sultan bertahan di safe zone bawah frame 9:16',()=>{
  const css=readFileSync(new URL('../apps/renderer-warung-bakso/style.css',import.meta.url),'utf8')
  assert.match(css,/#root\{[^}]*aspect-ratio:9\/16[^}]*overflow:hidden/)
  assert.match(css,/\.queue-card\{[^}]*left:var\(--menu-left,6%\)[^}]*bottom:13%[^}]*width:40%/)
  assert.match(css,/\.boards\{[^}]*bottom:13%[^}]*right:var\(--menu-left,6%\)[^}]*width:40%/)
})

test('S13 formatQueueRows & formatRankRows mengisi 2 papan berdampingan secara aman', () => {
  assert.deepEqual(formatQueueRows(snap('running', []), true), ['Belum ada antrean.', 'Pesan langsung masuk!'])
  assert.deepEqual(formatRankRows(snap('running', [])), [])

  const ten = Array.from({length: 10}, (_, i) => ({
    source: 'simulator', id: String(i), username: `UserPanjang${i}`, phase: 'WAITING', seat: null
  }))
  const rows = formatQueueRows(snap('running', ten), true)
  assert.equal(rows[0].startsWith('1. UserPanjang0'), true)
  assert.equal(rows.at(-1), '+7 menunggu')

  const ranks = formatRankRows(snap('running', [], {
    scores: [
      {id: 'u1', username: 'Siti', points: 12},
      {id: 'u2', username: 'Budi', points: 5}
    ]
  }))
  assert.deepEqual(ranks, [
    {name: '1. Siti', score: '12p · 🍜0', servedOrders: 0},
    {name: '2. Budi', score: '5p · 🍜0', servedOrders: 0}
  ])
})

test('S13/S12/S08 resolveBoardMessage menjaga identitas WARUNG BAKSO sambil mengubah tone warna tema', () => {
  assert.deepEqual(resolveBoardMessage(snap('running'), false), {
    tone: 'normal', title: 'WARUNG BAKSO', sub: 'NUSANTARA'
  })
  const bThanks = resolveBoardMessage(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 3}
  }), false)
  assert.equal(bThanks.tone, 'thanks')
  assert.equal(bThanks.title, 'WARUNG BAKSO')
  const bWarn = resolveBoardMessage(snap('running', [], {
    reminder: {id: 'u1', username: 'Hanad719', text: 'Hanad719, yuk selesaikan'}
  }), false)
  assert.equal(bWarn.tone, 'warn')
  assert.equal(bWarn.title, 'WARUNG BAKSO')
  const bSpilled = resolveBoardMessage(snap('running', [], {
    tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
  }), false)
  assert.equal(bSpilled.tone, 'spilled')
  assert.equal(bSpilled.title, 'WARUNG BAKSO')
})

test('S13 resolveSpotlight menampilkan kartu besar untuk thanks, teguran, dan meja penuh serta null saat normal', () => {
  assert.equal(resolveSpotlight(snap('running'), false), null)
  const gift = resolveSpotlight(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 3}
  }), false)
  assert.ok(gift && gift.tone === 'thanks' && gift.title.includes('Bima') && gift.sub.includes('3× Rose'))
  const warn = resolveSpotlight(snap('running', [], {
    reminder: {id: 'u1', username: 'Hanad719', text: 'Hanad719, yuk selesaikan'}
  }), false)
  assert.ok(warn && warn.tone === 'warn' && warn.sub.includes('Hanad719'))
  const spilled = resolveSpotlight(snap('running', [], {
    tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
  }), false)
  assert.ok(spilled && spilled.tone === 'spilled')
})

test('S13 Opsi A & B: rotasi petunjuk .mb-footer (BAKSO, BAYAR/KELUAR, BERSIH/JOGET, HUJAN/MALAM/PAGI) dan tips langit atas saat idle', () => {
  assert.match(pickCallHint(0, false), /BAKSO/)
  assert.match(pickCallHint(5, true), /BAYAR.*KELUAR/i)
  assert.match(pickCallHint(10, false), /BERSIH|JOGET/i)
  assert.match(pickCallHint(15, false), /HUJAN|MALAM|PAGI/i)
  assert.match(pickCallHint(0, false, true), /BERSIH/i)
  const tip0 = pickIdleTip(1)
  assert.ok(tip0 && tip0.tone === 'tip')
  // Detik 6..15 dalam siklus 16 detik -> langit kosong (null)
  assert.equal(pickIdleTip(8), null)
  // Event nyata selalu mengalahkan tips idle
  const giftSpot = resolveSpotlight(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 1}
  }), false, 1)
  assert.equal(giftSpot?.tone, 'thanks')
})


test('S15.3 resolveCookPill menampilkan transisi Sedang diracik -> Baru matang ✓ sesuai varian dan null saat jeda/offline', () => {
  const orderingSpicy = [
    {source: 'simulator', id: 'u1', username: 'Rina', phase: 'ORDERING', seat: null, variant: 'spicy' as const}
  ]
  assert.deepEqual(resolveCookPill(snap('running', orderingSpicy), true), {
    stage: 'cooking',
    badge: 'Sedang diracik',
    detail: 'BAKSO PEDAS buat Rina'
  })

  const receivingJumbo = [
    {source: 'simulator', id: 'u2', username: 'Bagas', phase: 'ORDERING', seat: null},
    {source: 'simulator', id: 'u1', username: 'Rina', phase: 'RECEIVING', seat: 0, variant: 'jumbo' as const}
  ]
  assert.deepEqual(resolveCookPill(snap('running', receivingJumbo), true), {
    stage: 'ready',
    badge: 'Baru matang ✓',
    detail: 'BAKSO JUMBO buat Rina'
  })

  const npcAtCounter = [
    {source: 'npc', id: 'npc-2', username: 'Pelanggan Tetap', phase: 'ORDERING', seat: null, npc: true}
  ]
  assert.deepEqual(resolveCookPill(snap('running', npcAtCounter), true), {
    stage: 'cooking',
    badge: 'Sedang diracik',
    detail: 'BAKSO buat Pelanggan Tetap'
  })

  const npcLocalReady = [
    {source: 'npc', id: 'npc-3', username: 'Pembeli Lokal', phase: 'RECEIVING', seat: 1, npc: true}
  ]
  assert.deepEqual(resolveCookPill(snap('running', npcLocalReady), true), {
    stage: 'ready',
    badge: 'Baru matang ✓',
    detail: 'BAKSO buat Pembeli Lokal'
  })

  const npcEmptyFallback = [
    {source: 'npc', id: 'npc-0', username: '   ', phase: 'ORDERING', seat: null, npc: true}
  ]
  assert.deepEqual(resolveCookPill(snap('running', npcEmptyFallback), true), {
    stage: 'cooking',
    badge: 'Sedang diracik',
    detail: 'BAKSO buat Tamu Warung'
  })

  assert.deepEqual(
    formatQueueRows(
      snap('running', [
        {source: 'npc', id: 'npc-2', username: 'Pelanggan Tetap', phase: 'WAITING', seat: null},
        {source: 'npc', id: 'npc-3', username: 'Pembeli Lokal', phase: 'WAITING', seat: null}
      ]),
      true
    ),
    ['1. Pelanggan Tetap', '2. Pembeli Lokal']
  )

  assert.equal(resolveCookPill(snap('paused', receivingJumbo), true), null)
  assert.equal(resolveCookPill(snap('running', receivingJumbo), false), null)
  assert.equal(
    resolveCookPill(snap('running', [{source: 'simulator', id: 'u3', username: 'Adi', phase: 'WAITING', seat: null}]), true),
    null
  )
})

test('S15.3 resolveChefBubble menyapa pelanggan biasa, mengenali langganan (>=3 porsi), dan memutar ajakan saat sepi di slot 7..10', () => {
  const recSpicy = [
    {source: 'simulator', id: 'u1', username: 'Dina', phase: 'RECEIVING', seat: 1, variant: 'spicy' as const}
  ]
  assert.equal(
    resolveChefBubble(snap('running', recSpicy, {scores: [{id: 'u1', username: 'Dina', points: 2}],servingShot:{id:1,source:'simulator',customerId:'u1',kind:'regular',remainingMs:3000}}), true, 8),
    'Bakso pedas buat Dina, monggo!'
  )

  const recRegularLoyal = [
    {source: 'simulator', id: 'u1', username: 'Dina', phase: 'RECEIVING', seat: 1}
  ]
  assert.equal(
    resolveChefBubble(snap('running', recRegularLoyal, {scores: [{id: 'u1', username: 'Dina', points: 3, servedOrders: 3}],servingShot:{id:2,source:'simulator',customerId:'u1',kind:'regular',remainingMs:3000}}), true, 2),
    'Siap Dina, langganan balik lagi!'
  )

  // Saat sepi (tanpa pelanggan di ORDERING/RECEIVING), muncul ajakan berkala pada slot detik 7..10 (S19 siklus tenang 42 detik)
  const call0 = resolveChefBubble(snap('running', []), true, 7)
  const call0End = resolveChefBubble(snap('running', []), true, 10)
  const call1 = resolveChefBubble(snap('running', []), true, 49)
  const call2 = resolveChefBubble(snap('running', []), true, 91)
  assert.equal(call0, 'Bakso hangat, pedas atau jumbo, monggo dipilih!')
  assert.equal(call0End, call0)
  assert.equal(call1, 'Kuah kaldu segar siap diracik, ketik BAKSO!')
  assert.equal(call2, 'Mau mangkuk besar? Ketik BAKSO JUMBO di chat!')

  // Di luar slot 7..10 harus null (tidak bertabrakan dengan pickIdleTip 0..4)
  assert.equal(resolveChefBubble(snap('running', []), true, 0), null)
  assert.equal(resolveChefBubble(snap('running', []), true, 6), null)
  assert.equal(resolveChefBubble(snap('running', []), true, 11), null)
  assert.equal(resolveChefBubble(snap('paused', []), true, 8), null)
  assert.equal(resolveChefBubble(snap('running', []), false, 8), null)
})


test('S15.3 createHud merender .cook-pill & .chef-bubble dengan textContent aman, menyegarkan via tick(), dan membersihkan saat dispose()', () => {
  class FakeEl {
    tagName: string
    className = ''
    hidden = false
    textContent = ''
    innerHTML = ''
    children: FakeEl[] = []
    parent: FakeEl | null = null
    classList = {
      toggle: (cls: string, force?: boolean) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean))
        const on = force ?? !set.has(cls)
        if (on) set.add(cls)
        else set.delete(cls)
        this.className = [...set].join(' ')
      }
    }
    constructor(tag: string) {
      this.tagName = tag
    }
    append(...nodes: FakeEl[]) {
      for (const n of nodes) {
        n.remove()
        n.parent = this
        this.children.push(n)
      }
    }
    replaceChildren(...nodes: FakeEl[]) {
      for (const c of this.children) c.parent = null
      this.children = []
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      this.parent.children = this.parent.children.filter(c => c !== this)
      this.parent = null
    }
    querySelector() {
      return null
    }
  }

  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {
    createElement: (tag: string) => new FakeEl(tag)
  }
  try {
    const stage = new FakeEl('div')
    const hud = createHud(stage as unknown as HTMLElement)

    // 1. Saat sepi di detik 0 -> belum ada pil maupun balon koki
    hud.update(snap('running', []), true, false, 0)
    const queueCard=stage.children.find(c=>c.className==='queue-card')
    assert.ok(queueCard,'kartu antrean tetap dirender saat kosong')
    assert.equal(queueCard.hidden,false)
    assert.equal(queueCard.children[0]?.textContent,'📋 Antre (0)')
    assert.equal(queueCard.children[1]?.children[0]?.textContent,'Belum ada antrean')
    assert.equal(stage.children.some(c => c.className.startsWith('cook-pill')), false)
    assert.equal(stage.children.some(c => c.className === 'chef-bubble'), false)

    // 2. tick(8) memunculkan balon ajakan koki berkala
    hud.tick(8)
    const idleBubble = stage.children.find(c => c.className === 'chef-bubble')
    assert.ok(idleBubble)
    assert.equal(idleBubble.textContent, 'Bakso hangat, pedas atau jumbo, monggo dipilih!')
    assert.equal(idleBubble.innerHTML, '')

    // 3. Pelanggan dengan karakter HTML masuk RECEIVING -> wajib tersimpan di textContent, bukan innerHTML
    hud.update(
      snap('running', [
        {source: 'simulator', id: 'u9', username: '<b>Raka</b>', phase: 'RECEIVING', seat: 0, variant: 'spicy' as const}
      ], {servingShot:{id:1,source:'simulator',customerId:'u9',kind:'regular',remainingMs:3000}}),
      true,
      false,
      8
    )
    const pill = stage.children.find(c => c.className.startsWith('cook-pill'))
    const bubble = stage.children.find(c => c.className === 'chef-bubble')
    assert.equal(pill, undefined, 'satu bidang: pil tidak tampil bersama ucapan')
    assert.ok(bubble)
    assert.equal(bubble.textContent, 'Bakso pedas buat <b>Raka</b>, monggo!')
    assert.equal(bubble.innerHTML, '')

    hud.update(snap('running',[{source:'simulator',id:'u10',username:'Budi',phase:'WAITING',seat:null}]),true,false,8)
    assert.equal(queueCard.children[0]?.textContent,'📋 Antre (1)')
    assert.equal(queueCard.children[1]?.children[0]?.children[0]?.textContent,'#1 @Budi')

    // 4. dispose() mencopot semua elemen HUD
    hud.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})

test('S15.3 resolveChefSpeech & createHud menahan visual balon sajian 3 detik dan memicu onChefSpeech tanpa duplikasi', () => {
  class FakeEl {
    tagName: string
    className = ''
    textContent = ''
    innerHTML = ''
    children: FakeEl[] = []
    parent: FakeEl | null = null
    classList = {
      toggle: (cls: string, force?: boolean) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean))
        const on = force ?? !set.has(cls)
        if (on) set.add(cls)
        else set.delete(cls)
        this.className = [...set].join(' ')
      }
    }
    constructor(tag: string) {
      this.tagName = tag
    }
    append(...nodes: FakeEl[]) {
      for (const n of nodes) {
        n.remove()
        n.parent = this
        this.children.push(n)
      }
    }
    replaceChildren(...nodes: FakeEl[]) {
      for (const c of this.children) c.parent = null
      this.children = []
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      this.parent.children = this.parent.children.filter(c => c !== this)
      this.parent = null
    }
    querySelector() {
      return null
    }
  }

  const spServe = resolveChefSpeech(
    snap('running', [{source: 'simulator', id: 'u9', username: 'Raka', phase: 'RECEIVING', seat: 0, variant: 'spicy' as const}], {servingShot:{id:1,source:'simulator',customerId:'u9',kind:'regular',remainingMs:3000}}),
    true,
    8
  )
  assert.ok(spServe)
  assert.equal(spServe.kind, 'serve')
  assert.equal(spServe.text, 'Bakso pedas buat Raka, monggo!')
  const spPrep=resolveChefSpeech(snap('running',[{source:'simulator',id:'u9',username:'Raka',phase:'RECEIVING',seat:0,variant:'spicy'}],{servingShot:{id:2,source:'simulator',customerId:'u9',kind:'regular',phase:'prepare',remainingMs:12000}}),true,8)
  assert.equal(spPrep?.kind,'prepare')
    assert.match(spPrep?.text??'',/Bakso pedas untuk Raka sedang disiapkan/i)
  assert.equal(resolveChefSpeech(snap('running', [{source:'simulator',id:'u9',username:'Raka',phase:'RECEIVING',seat:null}]),true,8),null,'belum tersaji tidak boleh bicara')

  const spIdle = resolveChefSpeech(snap('running', []), true, 7)
  assert.ok(spIdle)
  assert.equal(spIdle.kind, 'idle')

  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {
    createElement: (tag: string) => new FakeEl(tag)
  }
  try {
    const stage = new FakeEl('div')
    const speeches: ChefSpeech[] = []
    const hud = createHud(stage as unknown as HTMLElement, sp => speeches.push(sp))

    // t=8: event sajian sukses -> balon tampil & callback onChefSpeech terpanggil 1x
    const recSnap = snap('running', [
      {source: 'simulator', id: 'u9', username: 'Raka', phase: 'WALK_TO_SEAT', seat: 0, variant: 'spicy' as const}
    ],{servingShot:{id:1,source:'simulator',customerId:'u9',kind:'regular',remainingMs:3000}})
    hud.update(recSnap, true, false, 8)
    hud.update(recSnap, true, false, 8)
    assert.equal(speeches.length, 1)
    assert.equal(speeches[0].kind, 'serve')
    assert.equal(stage.children.find(c => c.className === 'chef-bubble')?.textContent, 'Bakso pedas buat Raka, monggo!')

    // t=9 & t=10: Raka sudah berjalan ke meja (WALK_TO_SEAT), meski detik 9..10 berada di slot idle 7..10,
    // balon sajian WAJIB ditahan selama 3 detik (t=8, 9, 10) dan tidak diganti/memicu suara idle
    const walkSnap = snap('running', [
      {source: 'simulator', id: 'u9', username: 'Raka', phase: 'WALK_TO_SEAT', seat: 0, variant: 'spicy' as const}
    ])
    hud.update(walkSnap, true, false, 9)
    assert.equal(stage.children.find(c => c.className === 'chef-bubble')?.textContent, 'Bakso pedas buat Raka, monggo!')
    hud.tick(10)
    assert.equal(stage.children.find(c => c.className === 'chef-bubble')?.textContent, 'Bakso pedas buat Raka, monggo!')
    assert.equal(speeches.length, 1)

    // t=11 (lewat 3 detik sejak t=8): hold berakhir dan di luar slot idle -> balon hilang bersih
    hud.tick(11)
    assert.equal(stage.children.some(c => c.className === 'chef-bubble'), false)

    // Jika balon sajian baru muncul di t=12 lalu sesi dijeda di t=13 -> hold langsung dibersihkan
    hud.update(
      snap('running', [{source: 'simulator', id: 'u2', username: 'Siti', phase: 'WALK_TO_SEAT', seat: 1}], {servedTotal: 1,servingShot:{id:2,source:'simulator',customerId:'u2',kind:'regular',remainingMs:3000}}),
      true,
      false,
      12
    )
    assert.equal(speeches.length, 2)
    assert.equal(stage.children.find(c => c.className === 'chef-bubble')?.textContent, 'Bakso hangat buat Siti, monggo!')
    hud.update(snap('paused', []), true, false, 13)
    assert.equal(stage.children.some(c => c.className === 'chef-bubble'), false)

    hud.dispose()
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})

test('S15 HUD Warung Bakso hanya menampilkan banner penutupan saat sesi closing', () => {
  class FakeEl {
    className = ''
    textContent = ''
    children: FakeEl[] = []
    parent: FakeEl | null = null
    classList = {toggle() {}}
    append(...nodes: FakeEl[]) {
      for (const node of nodes) {
        node.remove()
        node.parent = this
        this.children.push(node)
      }
    }
    replaceChildren(...nodes: FakeEl[]) {
      for (const child of this.children) child.parent = null
      this.children = []
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      this.parent.children = this.parent.children.filter(child => child !== this)
      this.parent = null
    }
    querySelector() { return null }
  }
  const previousDocument = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {createElement: () => new FakeEl()}
  try {
    const stage = new FakeEl()
    const hud = createHud(stage as unknown as HTMLElement)
    hud.update(snap('running', [], {
      liveSession: {durationSec: 60, elapsedSec: 35, remainingSec: 25, phase: 'closing'},
      dialogue: {id: 1, category: 'PRAISE', text: 'Terima kasih sudah hadir!'}
    }), true, false, 35)
    assert.equal(stage.children.some(el => /^(spotlight|cook-pill|chef-bubble)/.test(el.className)), false,
      'closing-overlay sendiri adalah satu-satunya banner teks pada slot penutupan')
    hud.dispose()
  } finally {
    if (previousDocument === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = previousDocument
  }
})

test('UI/UX 9:16: daftar gift, fever, banner dan peringkat mengikuti batas toko', async () => {
  const {readFileSync} = await import('node:fs')
  const {position} = await import('../apps/renderer-warung-bakso/layout.ts')

  const css = readFileSync('apps/renderer-warung-bakso/style.css', 'utf8')
  const boardTop = Number(css.match(/\.gift-board\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(boardTop >= 13.2 && boardTop <= 15, `.gift-board harus di zona aman atas (aktual: ${boardTop}%)`)
  assert.doesNotMatch(css, /@keyframes marqueeLeft/, 'Daftar gift statis tidak boleh memakai animasi marquee berjalan')
  assert.match(css, /\.gift-chip\.is-active\{/, 'Chip gift aktif wajib memiliki gaya sorotan .is-active')
  const feverTop = Number(css.match(/\.fever-bar\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(feverTop >= 21.8 && feverTop <= 22.1, `.fever-bar harus rapi tepat di bawah daftar gift 3 baris (aktual: ${feverTop}%)`)
  const spotlightTop = Number(css.match(/\.spotlight\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(spotlightTop >= 35 && spotlightTop <= 42, `.spotlight harus di bawah Buku Menu & bebas Hologram (aktual: ${spotlightTop}%)`)
  assert.match(css, /\.live-timer\{[^}]*top:12\.8%/, '.live-timer harus di bawah bar HP TikTok (12.8%) & terpisah dari Buku Menu')
  assert.match(css, /\.menu-book-wrap\{[^}]*top:15\.8%/, '.menu-book-wrap (Buku Menu 2-Halaman) harus di zona aman HP 15.8% bebas timer & bar TikTok')
  assert.doesNotMatch(css, /\.hype-hud\{/, 'Overlay .hype-hud kiri-bawah dihapus agar tidak menabrak kartu Sultan Bakso & kolom chat TikTok')
  assert.match(css, /#call\{[^}]*top:34\.2%/, '#call berada tepat di bawah Buku Menu (top 34.2%) bebas tabrakan')
  assert.match(css, /\.boards\{[^}]*bottom:13%/, '.boards (Sultan Bakso) harus berada pada bottom 13% aman di atas bar bawah HP')
  assert.match(css, /\.boards\{[^}]*right:var\(--menu-left,6%\)/, '.boards (Sultan Bakso) wajib dipatok di KANAN-BAWAH (right: 6%) bebas kolom komentar TikTok kiri-bawah')
  assert.match(css, /\.drone-rec-frame\{[^}]*inset:34\.2% 6% 27\.8% 6%/, 'Viewfinder Drone 360° harus sejajar batas kanan-kiri Buku Menu (6%)')
  const {SAFE_ZONES} = await import('../apps/renderer-warung-bakso/safe-zone.ts')
  assert.ok(SAFE_ZONES.bannerBottomPct + 2 <= SAFE_ZONES.hologramMinPct, 'Jarak aman antara Banner/Spotlight dan Hologram 3D minimal 2%')
  assert.equal(SAFE_ZONES.labelMaxLeftPct, 94, 'Batas sisi kanan nameplate mengikuti tepi viewport dengan margin lebar label')
  const {TIKTOK_STUDIO_STANDARD} = await import('../packages/game-sdk/index.ts')
  assert.equal(TIKTOK_STUDIO_STANDARD.canvasWidth, 1080)
  assert.equal(TIKTOK_STUDIO_STANDARD.canvasHeight, 1920)
  assert.equal(TIKTOK_STUDIO_STANDARD.requiresAdmin, false)

  // Badge khusus Sutradara 360° & Parade Bakso Sultan pada resolveSpotlight
  const droneSpot = resolveSpotlight(
    snap('running', [], {
      giftScene: {eventId: 'd1', key: 'drone', kind: 'rain'},
      thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Kacamata', count: 1}
    }),
    false
  )
  assert.ok(droneSpot && /SUTRADARA 360°/i.test(droneSpot.title), 'gift drone wajib menampilkan badge SUTRADARA 360°')

  const corgiSpot = resolveSpotlight(
    snap('running', [], {
      giftScene: {eventId: 'c1', key: 'corgi', kind: 'rain'},
      thanks: {kind: 'GIFT', username: 'Rian', giftName: 'Corgi', count: 1}
    }),
    false
  )
  assert.ok(corgiSpot && /MALING BAKSO/i.test(corgiSpot.title), 'gift corgi wajib menampilkan badge MALING BAKSO!')

  const {DEFAULT_CAMERA_LOOK} = await import('../apps/renderer-warung-bakso/camera.ts')
  assert.ok(DEFAULT_CAMERA_LOOK[1] >= 1.5, `kamera lookAt.y harus dinaikkan agar toko turun (aktual: ${DEFAULT_CAMERA_LOOK[1]})`)

  const p0 = position('WAITING', null, 0)
  const p1 = position('WAITING', null, 1)
  assert.notEqual(p0[1], p1[1], 'slot antrean bersebelahan harus memiliki stagger z agar label nama tidak bertumpuk')
})

test('ajakan mendapat kartu meski pesta like aktif, dan teguran S08 tetap lebih tinggi',()=>{
  const dialogue={id:7,category:'SOFT_CTA',text:'Ikuti warung ya!'}
  const state={dialogue,likeParty:true}
  assert.equal(resolveSpotlight(snap('running',[],state))?.dialogueId,7)
  assert.equal(resolveSpotlight(snap('running',[],{
    ...state,reminder:{id:'u1',username:'Kak',text:'Teman sudah antre'}
  }))?.tone,'warn')
  assert.equal(resolveSpotlight(snap('running',[],{
    ...state,thanks:{kind:'GIFT',username:'Kak',giftName:'Mawar'}
  }))?.dialogueId,undefined)
})

test('WB-HUD-CHALLENGE: resolveSpotlight merender kartu progres tantangan aktif dan perayaan won', () => {
  const active = resolveSpotlight(snap('running', [], {
    challenge: {id: 1, kind: 'challenge-joget', label: 'KETIK JOGET', progress: 1, goal: 2, remainingMs: 17400, status: 'active', text: 'Satu lagi!'}
  }))
  assert.equal(active?.tone, 'tip')
  assert.equal(active?.title, 'TANTANGAN: 1/2 KETIK JOGET · 18d')
  assert.equal(active?.sub, 'Satu lagi!')

  const won = resolveSpotlight(snap('running', [], {
    challenge: {id: 1, kind: 'challenge-joget', label: 'KETIK JOGET', progress: 2, goal: 2, remainingMs: 3000, status: 'won', text: 'Asyik menang!'}
  }))
  assert.equal(won?.tone, 'thanks')
  assert.match(won?.title ?? '', /TANTANGAN BERHASIL/i)
})
