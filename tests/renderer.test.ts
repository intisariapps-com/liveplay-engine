import test from 'node:test'
import assert from 'node:assert/strict'
import {position, tables, projectSeat} from '../apps/renderer/layout.ts'

test('empat kursi unik di sisi meja dan di luar lajur antrean', () => {
  assert.equal(new Set(tables.map((_,i)=>String(projectSeat(i)))).size, 4)
  tables.forEach(([x,z],i)=>{
    const [cx,cz]=position('EATING',i,0)
    assert.ok(Math.abs(cx)>1.7 && Math.abs(cx-x)<1)
    assert.ok(cz>z)
    assert.deepEqual(position('WALK_TO_SEAT',i,0),[cx,cz])
  })
})
test('antrean tidak menumpuk dan bergerak ke loket sebelum duduk', ()=>{
  const spots=Array.from({length:30},(_,i)=>position('WAITING',null,i))
  assert.equal(new Set(spots.map(String)).size,30)
  assert.ok(spots.every(([,z])=>z>position('ORDERING',null,0)[1]))
  assert.deepEqual(position('ORDERING',null,0),position('RECEIVING',2,0))
  // 10 antrean terlihat tersusun horizontal kiri-ke-kanan di atas zona papan S13 (z <= 4.1)
  assert.ok(spots.slice(0,10).every(([,z])=>z<=4.1))
  assert.ok(spots[0][0]>spots[4][0])
  assert.ok(position('SPAWN',null,0)[0]<-5)
})

test('geometri dan material yang dipakai bersama dilepas satu kali saat keluar',async()=>{
  const {disposeAssets}=await import('../apps/renderer/resources.ts')
  let count=0
  const shared={dispose(){count++}}
  disposeAssets([shared,shared,{dispose(){count++}}])
  assert.equal(count,2)
})
