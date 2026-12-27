import test from 'node:test'
import assert from 'node:assert/strict'
import { operatorToken, resolveIssue, saveOperatorToken, syncOperatorToken } from '../apps/dashboard/access.ts'

test('token dipulihkan di tab yang sama lalu diperbarui saat tautan baru dibuka',()=>{
  const location = {pathname:'/dashboard',hash:''}
  const urls:string[]=[]
  const history = {replaceState(_:unknown,_title:string,url?:string|URL|null){urls.push(String(url));location.hash=''}}
  const memory = new Map<string,string>()
  const sessionStorage = {
    getItem:(key:string)=>memory.get(key) ?? null,
    setItem:(key:string,value:string)=>{memory.set(key,value)},
    removeItem:(key:string)=>{memory.delete(key)}
  }
  const tab = {location,history,sessionStorage}
  assert.equal(operatorToken(tab),null)
  location.hash='#token=pertama'
  assert.equal(operatorToken(tab),'pertama')
  assert.equal(operatorToken(tab),'pertama')
  location.hash='#token=baru'
  assert.equal(operatorToken(tab),'baru')
  assert.equal(operatorToken(tab),'baru')
  location.hash='#token='
  assert.equal(operatorToken(tab),null)
  assert.equal(operatorToken(tab),null)
  assert.deepEqual(urls,['/dashboard','/dashboard','/dashboard'])
})

test('S17 token dibagikan lintas tab lewat localStorage dan sinkron ulang via syncOperatorToken', async () => {
  const location = {pathname:'/dashboard',hash:''}
  const history = {replaceState(){location.hash=''}}
  const sMem = new Map<string,string>()
  const lMem = new Map<string,string>()
  const mk = (m: Map<string,string>) => ({
    getItem:(k:string)=>m.get(k) ?? null,
    setItem:(k:string,v:string)=>{m.set(k,v)},
    removeItem:(k:string)=>{m.delete(k)}
  })
  const tab1 = {location,history,sessionStorage:mk(sMem),localStorage:mk(lMem)}
  saveOperatorToken(tab1, 'tok-persisten-1')
  // Tab baru (sessionStorage kosong) tetap memulihkan token dari localStorage
  const tab2 = {location,history,sessionStorage:mk(new Map()),localStorage:mk(lMem)}
  assert.equal(operatorToken(tab2), 'tok-persisten-1')

  // syncOperatorToken mengambil token baru dari endpoint sync lalu menyimpannya
  const synced = await syncOperatorToken(tab2, async () =>
    new Response(JSON.stringify({result:'accepted',token:'tok-rotasi-2'}), {status:200,headers:{'content-type':'application/json'}})
  )
  assert.equal(synced, 'tok-rotasi-2')
  assert.equal(operatorToken(tab2), 'tok-rotasi-2')

  // Jika ditolak (mode --strict-token), mengembalikan null tanpa menimpa token
  const denied = await syncOperatorToken(tab2, async () => new Response('{"result":"forbidden"}', {status:403}))
  assert.equal(denied, null)
})

test('operator membedakan token kedaluwarsa, akses ditolak, dan layanan belum tersedia',()=>{
  assert.equal(resolveIssue(401),'expired')
  assert.equal(resolveIssue(403),'forbidden')
  assert.equal(resolveIssue(503),'network')
})
