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

test('aktivitas, hasil event dan status anonim tanpa menghapus ringkasan',()=>{
  const lines:string[]=[]
  const log=monitor(line=>lines.push(line))
  log.session('running')
  log.viewer(true)
  log.comment('accepted')
  log.event({type:'LIKE',data:{count:5}},'accepted')
  log.event({type:'FOLLOW'},'accepted')
  log.event({type:'GIFT',data:{count:3,giftId:'rahasia'}},'ignored')
  log.event({type:'rahasia'},'invalid')
  log.activity([{id:'rahasia',phase:'EATING',seat:0}])
  log.activity([{id:'rahasia',phase:'LEAVING',seat:null}])
  log.activity([{id:'rahasia',phase:'LEAVING',seat:null}])
  log.activity([])
  log.status()
  assert.match(lines.at(-1)!,/Berjalan.*kursi 0.*selesai 1.*WS 1/)
  log.viewer(false)
  log.summary('running',0)
  assert.match(lines.at(-1)!,/pesanan diterima 1.*like 5.*follow 1.*gift 0.*WS 0/)
  const all=lines.join('\n')
  assert.match(all,/Like x5.*Uap/)
  assert.match(all,/Follow.*Lampu/)
  assert.match(all,/Gift x3.*Diabaikan/)
  assert.match(all,/kursi 1/)
  assert.doesNotMatch(all,/rahasia/)
  log.session('ready')
  log.status()
  assert.match(lines.at(-1)!,/selesai 0/)
})
