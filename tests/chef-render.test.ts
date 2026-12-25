import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chefStation,type ChefState,type CounterServicePhase} from '../apps/renderer/chef.ts'

function state(phase:ChefState['phase'],elapsedMs:number){
  return {phase,elapsedMs,durationMs:4000,batches:0,cleanups:0}
}

test('B2 gerakan mengikuti waktu server, bisa langsung masuk pertengahan aksi dan berhenti saat jeda',()=>{
  const station=chefStation()
  station.pose(state('prepare',1800),0,1)
  assert.ok(station.bowl.position.y>1.3)
  assert.equal(station.ladle.visible,false)
  station.pose(state('cook',1500),0,1)
  assert.ok(station.ladle.visible)
  const tip=station.ladle.position.clone()
  assert.ok(Math.hypot(tip.x-1.87,tip.z+2.2)<.55)
  station.pose(state('cook',1800),0,1)
  assert.ok(tip.distanceTo(station.ladle.position)>.05)
  station.pose(state('cook',1500),0,1)
  assert.deepEqual(station.ladle.position,tip)
  const joining=chefStation()
  joining.pose(state('cook',1500),0,1)
  assert.deepEqual(joining.ladle.position,tip)
  assert.deepEqual(joining.chef.position,station.chef.position)
})

test('C4 lap bergerak di permukaan meja, selesai hanya sekali, reset mengembalikan tampilan Beta 4',()=>{
  const station=chefStation()
  station.pose(state('clean',1000),0,1)
  assert.ok(station.cloth.visible)
  const start=station.cloth.position.clone()
  assert.ok(start.y>1.27 && start.y<1.35)
  station.pose(state('clean',2000),0,1)
  assert.ok(start.distanceTo(station.cloth.position)>.25)
  station.pose(state('done',1400),0,1)
  assert.ok(station.glints.visible)
  assert.equal(station.cloth.visible,false)
  station.pose(state('done',4500),0,1)
  assert.equal(station.glints.visible,false)
  station.pose(undefined,0,0)
  assert.deepEqual(station.bowl.position.toArray(),[0,1.28,-2])
  assert.equal(station.chef.position.x,-.56)
  assert.equal(station.glints.visible,false)
  assert.equal(station.ladle.visible,false)
  assert.equal(station.cloth.visible,false)
})

test('S15.2 koki bereaksi otomatis pada ORDERING dan RECEIVING saat idle namun mengutamakan aksi host',()=>{
  const station=chefStation()
  const orderingPhase:CounterServicePhase='ORDERING'
  station.pose(undefined,0,1.2,orderingPhase)
  assert.ok(station.chef.position.x>-0.5)
  assert.ok(station.chef.rotation.x>0.05)
  assert.equal(station.ladle.visible,false)

  const receivingPhase:CounterServicePhase='RECEIVING'
  station.pose(undefined,0,1.2,receivingPhase)
  assert.ok(station.chef.position.x>0.5)
  assert.equal(station.ladle.visible,true)
  assert.ok(station.bowl.position.z>-2)
  const frozenChef=station.chef.position.clone()
  const frozenLadle=station.ladle.position.clone()
  station.pose(undefined,0,1.2,receivingPhase)
  assert.deepEqual(station.chef.position,frozenChef)
  assert.deepEqual(station.ladle.position,frozenLadle)

  station.pose(state('clean',1000),0,1.2,receivingPhase)
  assert.equal(station.cloth.visible,true)
  assert.equal(station.ladle.visible,false)

  station.pose(undefined,0,1.2,null)
  assert.equal(station.chef.position.x,-0.56)
  assert.equal(station.ladle.visible,false)
  assert.deepEqual(station.bowl.position.toArray(),[0,1.28,-2])
})
