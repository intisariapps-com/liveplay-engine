import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {resolveBoardMessage} from '../apps/renderer/board.ts'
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
  resolveSpotlight,
  type ChefSpeech
} from '../apps/renderer/hud.ts'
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
    {name: '1. Siti', score: '12 porsi'},
    {name: '2. Budi', score: '5 porsi'}
  ])
})

test('S13/S12/S08 resolveBoardMessage menjaga identitas WARUNG BAKSO sambil mengubah tone warna tema', () => {
  assert.deepEqual(resolveBoardMessage(snap('running'), false), {
    tone: 'normal', title: 'WARUNG BAKSO', sub: 'N U S A N T A R A'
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
  assert.ok(gift && gift.tone === 'thanks' && gift.title.includes('Bima') && gift.sub.includes('3x Rose'))
  const warn = resolveSpotlight(snap('running', [], {
    reminder: {id: 'u1', username: 'Hanad719', text: 'Hanad719, yuk selesaikan'}
  }), false)
  assert.ok(warn && warn.tone === 'warn' && warn.sub.includes('Hanad719'))
  const spilled = resolveSpotlight(snap('running', [], {
    tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
  }), false)
  assert.ok(spilled && spilled.tone === 'spilled')
})

test('S13 Opsi A & B: rotasi petunjuk #call dan tips langit atas saat idle', () => {
  assert.match(pickCallHint(0, false), /BAKSO/)
  assert.match(pickCallHint(6, false), /PEDAS|JUMBO/i)
  assert.match(pickCallHint(12, true), /KELUAR/i)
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

test('S13 koordinat CSS 2 papan, Spotlight 2D area tenda & #call berada di zona aman 9:16', () => {
  const css = readFileSync('apps/renderer/style.css', 'utf8')
  assert.match(css, /\.spotlight\{[^}]*top:30%/)
  assert.match(css, /\.boards\{[^}]*bottom:24\.4%/)
  assert.match(css, /#call\{[^}]*bottom:18\.8%/)
  assert.equal(css.includes('#menu-badge'), false)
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
    resolveChefBubble(snap('running', recSpicy, {scores: [{id: 'u1', username: 'Dina', points: 2}]}), true, 8),
    'Bakso pedas buat Dina, monggo!'
  )

  const recRegularLoyal = [
    {source: 'simulator', id: 'u1', username: 'Dina', phase: 'RECEIVING', seat: 1}
  ]
  assert.equal(
    resolveChefBubble(snap('running', recRegularLoyal, {scores: [{id: 'u1', username: 'Dina', points: 3}]}), true, 2),
    'Siap Dina, langganan balik lagi!'
  )

  // Saat sepi (tanpa pelanggan di ORDERING/RECEIVING), muncul ajakan berkala pada slot detik 7..10 (siklus 18 detik)
  const call0 = resolveChefBubble(snap('running', []), true, 7)
  const call0End = resolveChefBubble(snap('running', []), true, 10)
  const call1 = resolveChefBubble(snap('running', []), true, 25)
  const call2 = resolveChefBubble(snap('running', []), true, 43)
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

test('S15.3 CSS .cook-pill & .chef-bubble menjaga zona aman 9:16 dengan animasi bubblePop tanpa translateX(-50%)', () => {
  const css = readFileSync('apps/renderer/style.css', 'utf8')
  assert.match(css, /\.cook-pill\{[^}]*top:34\.5%/)
  assert.match(css, /\.cook-pill\.cooking b\{[^}]*#d97706/)
  assert.match(css, /\.cook-pill\.ready b\{[^}]*#15803d/)
  assert.match(css, /@keyframes bubblePop\{/)
  const bubbleRule = css.match(/\.chef-bubble\{[^}]*\}/)?.[0] ?? ''
  assert.match(bubbleRule, /top:40\.5%/)
  assert.match(bubbleRule, /right:4\.8%/)
  assert.match(bubbleRule, /animation:bubblePop/)
  assert.equal(bubbleRule.includes('translateX(-50%)'), false)
})

test('S15.3 createHud merender .cook-pill & .chef-bubble dengan textContent aman, menyegarkan via tick(), dan membersihkan saat dispose()', () => {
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

  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {
    createElement: (tag: string) => new FakeEl(tag)
  }
  try {
    const stage = new FakeEl('div')
    const hud = createHud(stage as unknown as HTMLElement)

    // 1. Saat sepi di detik 0 -> belum ada pil maupun balon koki
    hud.update(snap('running', []), true, false, 0)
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
      ]),
      true,
      false,
      8
    )
    const pill = stage.children.find(c => c.className.startsWith('cook-pill'))
    const bubble = stage.children.find(c => c.className === 'chef-bubble')
    assert.ok(pill)
    assert.equal(pill.className, 'cook-pill ready')
    assert.equal(pill.children[0]?.textContent, 'Baru matang ✓')
    assert.equal(pill.children[1]?.textContent, 'BAKSO PEDAS buat <b>Raka</b>')
    assert.equal(pill.children[1]?.innerHTML, '')
    assert.ok(bubble)
    assert.equal(bubble.textContent, 'Bakso pedas buat <b>Raka</b>, monggo!')
    assert.equal(bubble.innerHTML, '')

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
    snap('running', [{source: 'simulator', id: 'u9', username: 'Raka', phase: 'RECEIVING', seat: 0, variant: 'spicy' as const}]),
    true,
    8
  )
  assert.ok(spServe)
  assert.equal(spServe.kind, 'serve')
  assert.equal(spServe.text, 'Bakso pedas buat Raka, monggo!')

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

    // t=8: Raka masuk RECEIVING -> balon tampil & callback onChefSpeech terpanggil 1x
    const recSnap = snap('running', [
      {source: 'simulator', id: 'u9', username: 'Raka', phase: 'RECEIVING', seat: 0, variant: 'spicy' as const}
    ])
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
      snap('running', [{source: 'simulator', id: 'u2', username: 'Siti', phase: 'RECEIVING', seat: 1}], {servedTotal: 1}),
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

test('UI/UX 9:16: toko diturunkan, .spotlight di area tenda, #call tetap 18.8%, dan antrean zig-zag anti-tumpuk', async () => {
  const {readFileSync} = await import('node:fs')
  const {position} = await import('../apps/renderer/layout.ts')

  const css = readFileSync('apps/renderer/style.css', 'utf8')
  const spotlightTop = Number(css.match(/\.spotlight\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  const lampTop = Number(css.match(/\.lamp-goal\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(spotlightTop >= 26 && spotlightTop <= 36, `.spotlight harus di area tenda (aktual: ${spotlightTop}%)`)
  assert.ok(lampTop >= 14 && lampTop <= 24, `.lamp-goal harus bebas UI TikTok atas (aktual: ${lampTop}%)`)
  assert.match(css, /#call\{[^}]*bottom:18\.8%/)

  const indexSrc = readFileSync('apps/renderer/index.ts', 'utf8')
  const lookY = Number(indexSrc.match(/view\.lookAt\(\s*0\s*,\s*([0-9.]+)\s*,/)?.[1] ?? 0)
  assert.ok(lookY >= 1.5, `kamera lookAt.y harus dinaikkan agar toko turun (aktual: ${lookY})`)

  const p0 = position('WAITING', null, 0)
  const p1 = position('WAITING', null, 1)
  assert.notEqual(p0[1], p1[1], 'slot antrean bersebelahan harus memiliki stagger z agar label nama tidak bertumpuk')
})
