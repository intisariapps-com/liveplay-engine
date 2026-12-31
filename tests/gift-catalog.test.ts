import test from 'node:test'
import assert from 'node:assert/strict'
import {V3_GIFTS, giftMenu, resolveGift, simulatorGift} from '../games/warung-bakso/gifts.ts'
import {simulateGift} from '../apps/dashboard/simulator.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {defaultMix} from '../games/warung-bakso/ambience.ts'

test('V3-1 katalog memiliki 13 konsep unik dan sumber data simulator konsisten dengan resolver', () => {
  assert.equal(V3_GIFTS.length,13)
  assert.equal(new Set(V3_GIFTS.map(g=>g.key)).size,13)
  for(const entry of V3_GIFTS){
    const event=simulatorGift(entry.key)
    assert.equal(resolveGift(event.giftId,event.giftName).key,entry.key)
    const simulated=simulateGift('Budi',entry.key)
    assert.equal(resolveGift(simulated.data.giftId,simulated.data.giftName).key,entry.key)
  }
  assert.equal(resolveGift(simulateGift('Budi','doughnut').data.giftId,simulateGift('Budi','doughnut').data.giftName).key,'tornado')
})

test('Daftar Warung 6 Gift menamai animasi yang dipakai dan menyebut scene Galaxy T5/T6 yang sama', () => {
  const items = giftMenu()
  assert.equal(items.length, 6)
  assert.deepEqual(items.map(item => item.action), [
    'Hujan Mawar',
    'Bakso Jumbo Jatuh',
    'Topan Bakso',
    'Parade Bakso Sultan',
    'Nebula & Salto (Galaxy)',
    'Nebula & Salto (Galaxy; scene sama dengan T5)'
  ])
})

test('V3-1 pemetaan ID & alias Blueprint V3 (Es Krim->snow, Parfum->giantbakso, Topi->antigrav, Kacamata->drone, Donat->tornado)', () => {
  assert.equal(resolveGift('5655','Rose').kind,'flower')
  assert.equal(resolveGift('999','Mawar').kind,'flower')
  assert.equal(resolveGift('101','Coffee').kind,'coffee')
  assert.equal(resolveGift('5269','Galaxy').kind,'party')
  assert.equal(resolveGift('5879').kind,'party')
  assert.equal(resolveGift('6064').kind,'party')
  assert.equal(resolveGift('156550').kind,'rain')
  assert.equal(resolveGift('not-rose').kind,'rain')
  assert.equal(resolveGift('x','Heart Car').kind,'rain')
  assert.equal(resolveGift('5655','Coffee').key,'rose')
  assert.equal(resolveGift('x','Lion').kind,'party')

  // Pemetaan spesifik Blueprint Psikologi V3
  assert.equal(resolveGift('x','Es Krim').key,'snow')
  assert.equal(resolveGift('x','Ice Cream Cone').key,'snow')
  assert.equal(resolveGift('x','Ice Cream').key,'snow')
  assert.equal(resolveGift('x','Finger Heart').key,'nightparty')
  assert.equal(resolveGift('x','Doughnut').key,'tornado')
  assert.equal(resolveGift('x','Donat').key,'tornado')
  assert.equal(resolveGift('x','Chili').key,'chili')
  assert.equal(resolveGift('x','Parfum').key,'giantbakso')
  assert.equal(resolveGift('x','Perfume').key,'giantbakso')
  assert.equal(resolveGift('x','Topi').key,'antigrav')
  assert.equal(resolveGift('x','Cap').key,'antigrav')
  assert.equal(resolveGift('x','Corgi').key,'corgi')
  assert.equal(resolveGift('x','Kacamata').key,'drone')
  assert.equal(resolveGift('x','Sunglasses').key,'drone')
  assert.equal(resolveGift('x','Money Gun').key,'moneygun')

  // Multi-ID numerik resmi TikTok LIVE (variasi regional/server)
  assert.equal(resolveGift('5827').key,'snow')
  assert.equal(resolveGift('5487').key,'nightparty')
  assert.equal(resolveGift('6267').key,'corgi')
  assert.equal(resolveGift('11046').key,'galaxy')
  assert.equal(resolveGift('5269').key,'galaxy')
})

test('S25 giftMenu mengembalikan 6 item kurasi 6-Tier (2 baris) untuk simulator & tikfinity serta menghormati filter', () => {
  const menu=giftMenu('', 'simulator')
  assert.equal(menu.length,6)
  assert.equal(menu.filter(x=>x.row===1).length,3)
  assert.equal(menu.filter(x=>x.row===2).length,3)
  for(const item of menu){
    assert.ok(item.icon && item.gift && item.action, 'setiap item menu harus punya icon, gift, dan action')
  }

  const filtered=giftMenu('5655','simulator')
  assert.equal(filtered.length,1)
  assert.equal(filtered[0].gift,'Rose')

  const liveMenu=giftMenu('', 'tikfinity')
  assert.equal(liveMenu.length,6)
  assert.equal(restaurant(defaults,undefined,defaultMix,'tikfinity').snapshot().giftMenu?.length,6)
})
