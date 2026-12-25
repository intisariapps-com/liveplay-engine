import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {DisplayHealth} from '../packages/game-sdk/index.ts'
import {displayRows} from '../apps/dashboard/health.ts'

const preview:DisplayHealth={displayId:'p',kind:'preview',status:'healthy',ageMs:20}
const live:DisplayHealth={...preview,kind:'game',displayId:'g'}

test('A4 pratinjau aktif tidak menyembunyikan game tanpa laporan atau terputus',()=>{
  const only=displayRows('a',{sessionId:'a',displays:[preview]})
  assert.deepEqual(only.map(x=>x.status),['missing','healthy'])
  assert.match(only[0].hint,/Buka game/)
  const rows=displayRows('a',{sessionId:'a',displays:[preview,{...live,status:'disconnected'},live]})
  assert.deepEqual(rows.map(x=>x.status),['disconnected','healthy','healthy'])
  assert.notEqual(rows[0].title,rows[1].title)
  assert.match(rows[0].hint,/server/)
})

test('A4 sembunyikan laporan sesi lama dan data tanpa koneksi',()=>{
  const operator={sessionId:'a',displays:[live]}
  for(const rows of [displayRows('b',operator),displayRows(undefined,operator),displayRows('a',{})]){
    assert.deepEqual(rows.map(x=>x.status),['waiting','waiting'])
  }
})

test('A4 tindakan pemulihan sesuai kondisi tampilan',()=>{
  for(const status of ['stalled','hidden','stale'] as const){
    const rows=displayRows('a',{sessionId:'a',displays:[{...live,status},preview]})
    assert.equal(rows[0].status,status)
    assert.ok(rows[0].hint)
    assert.equal(rows[1].hint,'')
  }
})
