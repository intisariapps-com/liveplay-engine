import test from 'node:test'
import assert from 'node:assert/strict'
import { operatorToken, resolveIssue } from '../apps/dashboard/access.ts'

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

test('operator membedakan token kedaluwarsa, akses ditolak, dan layanan belum tersedia',()=>{
  assert.equal(resolveIssue(401),'expired')
  assert.equal(resolveIssue(403),'forbidden')
  assert.equal(resolveIssue(503),'network')
})
