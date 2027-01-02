import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {VIP_ENERGY_COST, VIP_LIKES_PER_ENERGY} from '../games/warung-bakso/vip.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('WB-VIP-ENERGY: energi pribadi per user & sesi otomatis 0 di sesi baru, isolasi sumber', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 's1', 'u1'), {likes: 0, energy: 0, vipUnlocks: 0})
    store.addUserLikesForEnergy('warung-bakso', 'tikfinity', 's1', 'u1', 7, VIP_LIKES_PER_ENERGY)
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 's1', 'u1'), {likes: 7, energy: 0, vipUnlocks: 0})
    store.addUserLikesForEnergy('warung-bakso', 'tikfinity', 's1', 'u1', 5, VIP_LIKES_PER_ENERGY)
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 's1', 'u1'), {likes: 12, energy: 1, vipUnlocks: 0})
    // Sesi baru otomatis 0
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 's2', 'u1'), {likes: 0, energy: 0, vipUnlocks: 0})
    // Sumber berbeda tetap terisolasi
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'simulator', 's1', 'u1'), {likes: 0, energy: 0, vipUnlocks: 0})
  } finally {
    db.close()
  }
})

test('WB-VIP-ENERGY: consume menghormati kapasitas akses tanpa menghabiskan energi yang belum dapat ditukar',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createViewerStore(db)
    store.addUserLikesForEnergy('warung-bakso','simulator','cap-s1','u-cap',300,VIP_LIKES_PER_ENERGY)
    assert.deepEqual(store.consumeUserEnergyForVip('warung-bakso','simulator','cap-s1','u-cap',VIP_ENERGY_COST,1),{unlockedCount:1,energy:15,vipUnlocks:1})
  }finally{db.close()}
})

test('WB-VIP-ENERGY: 150 like (15 energi = setara 1 Rose) membuka akses VIP 30 detik & memotong saldo energi', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const g = restaurant({...defaults, npc: false, npcCount: 0}, undefined, undefined, 'tikfinity', undefined, store)
    g.setSessionId?.('energy-s1')
    const needed = VIP_ENERGY_COST * VIP_LIKES_PER_ENERGY
    assert.equal(g.onEvent({id: 'l1', source: 'tikfinity', timestamp: 1, user: {id: 'u1', username: 'Rani'}, type: 'LIKE', data: {count: needed - 1}}), 'accepted')
    assert.equal(g.snapshot().customers.find(c => c.id === 'u1')?.vip, undefined, 'kurang 1 like belum boleh membuka VIP')
    assert.equal(g.onEvent({id: 'l2', source: 'tikfinity', timestamp: 2, user: {id: 'u1', username: 'Rani'}, type: 'LIKE', data: {count: 1}}), 'accepted')
    const vip = g.snapshot().customers.find(c => c.id === 'u1')
    assert.equal(vip?.vip, true, '150 like wajib membuka akses VIP')
    assert.equal(vip?.vipRemainingMs, 30_000)
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 'energy-s1', 'u1'), {likes: needed, energy: 0, vipUnlocks: 1})

    // Reset kuota sesi menghapus user_session_energy tanpa menyentuh viewer_profiles
    store.record('warung-bakso', {id: 'j1', source: 'tikfinity', timestamp: 3, user: {id: 'u1', username: 'Rani'}, type: 'JOIN', data: {}}, 'energy-s1', 'accepted')
    store.resetSessionQuota('warung-bakso', 'tikfinity')
    assert.deepEqual(store.getUserSessionEnergy('warung-bakso', 'tikfinity', 'energy-s1', 'u1'), {likes: 0, energy: 0, vipUnlocks: 0})
    assert.equal(store.find('warung-bakso', 'tikfinity', 'u1')?.username, 'Rani')
  } finally {
    db.close()
  }
})
