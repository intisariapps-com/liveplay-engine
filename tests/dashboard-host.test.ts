import test from 'node:test'
import assert from 'node:assert/strict'
import {chefActivity} from '../games/warung-bakso/activity.ts'
import {chefControl,hostCommand} from '../apps/dashboard/host.ts'

test('C3 perintah koki unik, terikat sesi dan tidak memuat data penonton',()=>{
  const one=hostCommand('abc','cook'), two=hostCommand('abc','clean')
  assert.notEqual(one.requestId,two.requestId)
  assert.match(one.requestId,/^[a-zA-Z0-9_-]{1,64}$/)
  assert.deepEqual(one,{action:'cook',sessionId:'abc',requestId:one.requestId})
  assert.equal(two.action,'clean')
})
test('C3 hanya sesi berjalan yang terhubung dengan koki siap boleh dikendalikan',()=>{
  const cook=chefActivity()
  for(const status of ['ready','paused','destroyed'] as const){
    assert.ok(chefControl(cook.snapshot(),status,false).disabled)
  }
  assert.ok(chefControl(cook.snapshot(),'running',true).disabled)
  assert.ok(chefControl(undefined,'running',false).disabled)
  assert.equal(chefControl(cook.snapshot(),'running',false).disabled,false)
})
test('C3 progres mengikuti fase server hingga selesai, termasuk selama jeda',()=>{
  const cook=chefActivity()
  cook.start('cook')
  cook.tick(1000)
  assert.equal(chefControl(cook.snapshot(),'running',false).progress,50)
  cook.tick(2000)
  const paused=chefControl(cook.snapshot(),'paused',false)
  assert.equal(paused.progress,20)
  assert.match(paused.label,/dijeda/i)
  assert.ok(paused.disabled)
  cook.tick(4000)
  const done=chefControl(cook.snapshot(),'running',false)
  assert.equal(done.progress,100)
  assert.ok(done.disabled)
  cook.tick(2000)
  assert.equal(chefControl(cook.snapshot(),'running',false).progress,null)
  cook.start('clean')
  assert.ok(chefControl(cook.snapshot(),'running',false).disabled)
})
