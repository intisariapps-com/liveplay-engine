import test from 'node:test'
import assert from 'node:assert/strict'
import {acceptSnapshot} from '../packages/client/index.ts'

test('abaikan urutan lama dan duplikat, terima reset serta snapshot awal',()=>{
  const a = {sessionId:'a',seq:3}
  assert.ok(acceptSnapshot(undefined,a))
  assert.ok(!acceptSnapshot(a,a))
  assert.ok(!acceptSnapshot(a,{...a,seq:1}))
  assert.ok(acceptSnapshot(a,{...a,seq:4}))
  assert.ok(acceptSnapshot(a,{sessionId:'b',seq:0}))
})
