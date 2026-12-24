import test from 'node:test'
import assert from 'node:assert/strict'
import {monitor} from '../apps/server/monitor.ts'

test('ringkasan tetap menghitung saat rincian dibatasi, lalu kembali nol',()=>{
  const lines:string[]=[]
  const log=monitor(s=>lines.push(s))
  log.source(true)
  log.connection('connected')
  for(let i=0;i<100;i++){
    log.frame(true)
    log.comment('accepted')
  }
  log.frame(true,'Periksa userId')
  assert.ok(lines.length<=13)
  log.summary('running',3)
  assert.match(lines.at(-1)!,/data 101.*chat 101.*format ditolak 1.*pesanan diterima 100.*pelanggan aktif 3/)
  log.summary('running',0)
  assert.match(lines.at(-1)!,/data 0.*chat 0.*pesanan diterima 0/)
  log.source(false)
  log.comment('cooldown')
  assert.match(lines.at(-1)!,/Simulator lokal.*Jeda pesanan/)
})
