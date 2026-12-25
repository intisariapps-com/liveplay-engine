import test from 'node:test'
import assert from 'node:assert/strict'
import {position, tables, projectSeat} from '../apps/renderer/layout.ts'
import {sampleChefClean} from '../apps/renderer/chef.ts'

function dist([ax, az]: [number, number], [bx, bz]: [number, number]) {
  return Math.hypot(ax - bx, az - bz)
}

test('empat kursi unik di sisi meja dan di luar lajur antrean', () => {
  assert.equal(new Set(tables.map((_,i)=>String(projectSeat(i)))).size, 4)
  tables.forEach(([x,z],i)=>{
    const [cx,cz]=position('EATING',i,0)
    assert.ok(Math.abs(cx)>1.7 && Math.abs(cx-x)<1)
    assert.ok(cz>z)
    assert.deepEqual(position('WALK_TO_SEAT',i,0),[cx,cz])
  })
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
  const {disposeAssets}=await import('../apps/renderer/resources.ts')
  let count=0
  const shared={dispose(){count++}}
  disposeAssets([shared,shared,{dispose(){count++}}])
  assert.equal(count,2)
})
