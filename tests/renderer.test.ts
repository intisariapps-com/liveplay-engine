import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {position, tables, projectSeat, leavePath, leaveTarget, paymentPath, giftPresentationPosition} from '../apps/renderer-warung-bakso/layout.ts'
import {sampleChefClean} from '../apps/renderer-warung-bakso/chef.ts'
import {actor, actorRig} from '../apps/renderer-warung-bakso/art.ts'
import {createTableStacks} from '../apps/renderer-warung-bakso/tables.ts'
import {formatVipTimerLabel} from '../apps/renderer-warung-bakso/vip-label.ts'

function dist([ax, az]: [number, number], [bx, bz]: [number, number]) {
  return Math.hypot(ax - bx, az - bz)
}

test('WB-VIP-SEAT-ALL-6-GIFTS: timer nameplate VIP memakai format menit:detik stabil', () => {
  assert.equal(formatVipTimerLabel(30_000), 'VIP · 00:30')
  assert.equal(formatVipTimerLabel(60_000), 'VIP · 01:00')
  assert.equal(formatVipTimerLabel(90_500), 'VIP · 01:31', 'sisa parsial dibulatkan ke atas agar tidak tampil 00 sebelum habis')
  assert.equal(formatVipTimerLabel(1_800_000), 'VIP · 30:00', 'cap VIP 30 menit muat tanpa jam')
  assert.equal(formatVipTimerLabel(-1), 'VIP · 00:00')
})

test('dua belas kursi unik di kanan-kiri 2 meja panjang dan di luar lajur antrean', () => {
  assert.equal(new Set(tables.map((_,i)=>String(projectSeat(i)))).size, 12)
  tables.forEach(([x,z],i)=>{
    const [cx,cz]=position('EATING',i,0)
    assert.ok(Math.abs(cx)>1.7 && Math.abs(cx-x)<1)
    assert.ok(Math.abs(cz - z) < 1e-6, `kursi ${i} harus sejajar baris meja (cz=${cz}, z=${z})`)
    assert.deepEqual(position('WALK_TO_SEAT',i,0),[cx,cz])
  })
})

test('pelanggan dari setiap kursi berjalan keluar lewat tepi kiri atau kanan', () => {
  for (let seat = 0; seat < tables.length; seat++) {
    const [seatX] = projectSeat(seat)
    const [exitX] = leaveTarget(seat)
    assert.ok(Math.abs(exitX) >= 6.4, `kursi ${seat} berhenti di tengah pada x=${exitX}`)
    assert.equal(Math.sign(exitX), Math.sign(seatX), `kursi ${seat} keluar dari sisi meja yang salah`)
    assert.deepEqual(position('LEAVING', seat, 0), leaveTarget(seat))
    assert.deepEqual(position('DINE_AND_DASH', seat, 0), leaveTarget(seat))
    const path = leavePath(seat)
    assert.deepEqual(path.at(-1), leaveTarget(seat))
    if (Math.abs(seatX) < 3) {
      assert.equal(path.length, 2, `kursi sisi dalam ${seat} perlu memutar ujung meja`)
      assert.equal(path[0][0], seatX)
      assert.ok(path[0][1] < 1.8 || path[0][1] > 7.5)
    }
  }
})

test('pelanggan yang bayar mendatangi koki lewat sisi meja dan berkumpul di depan konter', () => {
  for (let seat=0;seat<tables.length;seat++) {
    const [sx]=projectSeat(seat),path=paymentPath(seat)
    assert.equal(Math.sign(path[0][0]),Math.sign(sx))
    assert.ok(Math.abs(path[0][0])>=4,'lintasan awal keluar dari sisi meja')
    assert.deepEqual(path.at(-1),[0,-0.64])
    assert.deepEqual(position('WALK_TO_CHEF',seat,0),[0,-0.64])
    assert.deepEqual(position('PAYING',seat,0),[0,-0.64])
  }
})

test('penerima gift yang belum duduk bergerak ke pusat panggung selama adegan gift', () => {
  assert.deepEqual(giftPresentationPosition('ORDERING',null,0,true),[0,1.35])
  assert.deepEqual(giftPresentationPosition('EATING',2,0,true),[0,1.35])
  assert.deepEqual(giftPresentationPosition('EATING',2,0,false),position('EATING',2,0))
})

test('tumpukan mangkuk kotor berada di atas tepi daun meja panjang per slot', () => {
  const scene = new T.Scene()
  createTableStacks(scene, {} as HTMLElement)
  assert.equal(scene.children.length, tables.length)
  tables.forEach(([x, z], i) => {
    const g = scene.children[i]
    assert.ok(Math.abs(g.position.x - x) < 1e-6)
    assert.ok(Math.abs(g.position.y - 0.99) < 1e-6)
    assert.ok(Math.abs(g.position.z - z) < 1e-6)
  })
})

test('actorRig memisahkan mata, happyEyes, dan kedua tangan serta berbagi geometri saat clone()', () => {
  const rig = actorRig(0)
  const full = actor(0)
  assert.ok(rig.group instanceof T.Group)
  assert.ok(rig.group.children.includes(rig.torso))
  assert.ok(rig.group.children.includes(rig.eyes))
  assert.ok(rig.group.children.includes(rig.happyEyes))
  assert.ok(rig.group.children.includes(rig.leftHand))
  assert.ok(rig.group.children.includes(rig.rightHand))

  // Torso tidak boleh menduplikasi geometri mata dan kedua tangan
  const vCount = (m: T.Mesh) => m.geometry.getAttribute('position').count
  assert.equal(
    vCount(rig.torso) + vCount(rig.eyes) + vCount(rig.leftHand) + vCount(rig.rightHand),
    vCount(full)
  )

  assert.ok(Math.abs(rig.eyes.position.y - 1.092) < 1e-6)
  assert.ok(Math.abs(rig.eyes.position.z - 0.431) < 1e-6)
  assert.equal(rig.happyEyes.visible, false)
  assert.ok(Math.abs(rig.happyEyes.position.y - 1.095) < 1e-6)
  assert.ok(Math.abs(rig.happyEyes.position.z - 0.433) < 1e-6)

  assert.notEqual(rig.leftHand, rig.torso)
  assert.notEqual(rig.rightHand, rig.torso)
  assert.notEqual(rig.leftHand, rig.rightHand)
  assert.ok(Math.abs(rig.leftHand.position.x - -0.34) < 1e-6)
  assert.ok(Math.abs(rig.rightHand.position.x - 0.34) < 1e-6)
  assert.ok(Math.abs(rig.leftHand.position.y - 0.49) < 1e-6)
  assert.ok(Math.abs(rig.rightHand.position.y - 0.49) < 1e-6)
  assert.ok(Math.abs(rig.leftHand.position.z - 0.112) < 1e-6)
  assert.ok(Math.abs(rig.rightHand.position.z - 0.112) < 1e-6)

  // Ubah state rig asli sebelum clone untuk memastikan clone mengembalikan posisi awal bersih
  rig.eyes.scale.y = 0.12
  rig.happyEyes.visible = true
  rig.leftHand.position.y = 0.8

  const copy = rig.clone()
  assert.notEqual(copy.group, rig.group)
  assert.notEqual(copy.torso, rig.torso)
  assert.notEqual(copy.eyes, rig.eyes)
  assert.notEqual(copy.happyEyes, rig.happyEyes)
  assert.notEqual(copy.leftHand, rig.leftHand)
  assert.notEqual(copy.rightHand, rig.rightHand)

  assert.equal(copy.torso.geometry, rig.torso.geometry)
  assert.equal(copy.eyes.geometry, rig.eyes.geometry)
  assert.equal(copy.happyEyes.geometry, rig.happyEyes.geometry)
  assert.equal(copy.leftHand.geometry, rig.leftHand.geometry)
  assert.equal(copy.rightHand.geometry, rig.rightHand.geometry)

  assert.equal(copy.eyes.scale.y, 1)
  assert.equal(copy.happyEyes.visible, false)
  assert.ok(Math.abs(copy.leftHand.position.x - -0.34) < 1e-6)
  assert.ok(Math.abs(copy.leftHand.position.y - 0.49) < 1e-6)
  assert.ok(Math.abs(copy.rightHand.position.x - 0.34) < 1e-6)
})
test('antrean tidak menumpuk, bebas tabrakan meja/kursi, dan bergerak ke loket sebelum duduk', ()=>{
  const spots=Array.from({length:30},(_,i)=>position('WAITING',null,i))
  assert.equal(new Set(spots.map(String)).size,30)
  assert.ok(spots.every(([,z])=>z>position('ORDERING',null,0)[1]))
  assert.deepEqual(position('ORDERING',null,0),position('RECEIVING',2,0))
  // 10 antrean terlihat berada di plaza kiri-ke-kanan + lorong tengah (z <= 5.5, bebas papan S13)
  const visible = spots.slice(0,10)
  assert.ok(visible.every(([,z])=>z<=5.5))
  assert.ok(visible[0][0]>visible[4][0])
  assert.ok(position('SPAWN',null,0)[0]<-5)
  const spawnSpots=Array.from({length:10},(_,i)=>position('SPAWN',null,i))
  assert.equal(new Set(spawnSpots.map(String)).size,10,'pelanggan yang masuk bersamaan harus memakai titik spawn terpisah')
  assert.ok(spawnSpots.every(([x])=>x < -5),'setiap titik spawn harus mulai di luar sisi kiri panggung')
  assert.ok(spawnSpots.every(([x],i)=>x < position('WAITING',null,i)[0]),'karakter harus berjalan masuk dari kiri menuju slot antreannya')
  // Jarak aman Euclidean terhadap 4 meja (>= 1.35), 4 kursi (>= 1.25), dan antar titik antrean (>= 0.9)
  const seats = tables.map((_, i) => projectSeat(i))
  for (let i = 0; i < visible.length; i++) {
    for (const t of tables) assert.ok(dist(visible[i], t) >= 1.35, `spot ${i} terlalu dekat meja ${t}`)
    for (const s of seats) assert.ok(dist(visible[i], s) >= 1.25, `spot ${i} terlalu dekat kursi ${s}`)
    for (let j = i + 1; j < visible.length; j++) {
      assert.ok(dist(visible[i], visible[j]) >= 0.9, `spot ${i} dan ${j} terlalu rapat`)
    }
  }
})

test('jalur keluar koki memutar lewat lorong samping gerobak tanpa menembus meja loket', () => {
  for (let seat = 0; seat < tables.length; seat++) {
    for (let step = 0; step <= 40; step++) {
      const p = step / 40
      const pt = sampleChefClean(seat, p)
      const insideCounter = Math.abs(pt.x) < 3.55 && pt.z > -2.35 && pt.z < -1.55
      assert.equal(insideCounter, false, `koki menembus loket pada seat=${seat} p=${p} (${pt.x.toFixed(2)}, ${pt.z.toFixed(2)})`)
    }
  }
})

test('geometri dan material yang dipakai bersama dilepas satu kali saat keluar',async()=>{
  const {disposeAssets}=await import('../apps/renderer-warung-bakso/resources.ts')
  let count=0
  const shared={dispose(){count++}}
  disposeAssets([shared,shared,{dispose(){count++}}])
  assert.equal(count,2)
})
