import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'

const duration = 60_000
const threshold = 250
async function until(predicate) {
  const limit = performance.now()+5_000
  while (!predicate()) {
    assert.ok(performance.now()<limit,'Snapshot tidak diterima dalam 5 detik')
    await sleep(10)
  }
}

async function measure(count) {
  const token = randomUUID()
  const app = buildServer({token,requestsPerSecond:2000})
  const url = await app.listen({host:'127.0.0.1',port:0})
  const pending = new Map()
  const latency = []
  let last, error
  const connections = []
  async function connect(){
    const socket = new WebSocket(url.replace('http','ws')+'/ws')
    connections.push(socket)
    let first
    socket.onmessage = ({data})=>{
      const now = performance.now()
      const snapshot = JSON.parse(data)
      if (!first) first = snapshot
      else if (snapshot.seq<=last.seq) error = 'Urutan seq tidak naik'
      last = snapshot
      for (const {id} of snapshot.state.customers) {
        if (pending.has(id)) {
          latency.push(now-pending.get(id))
          pending.delete(id)
        }
      }
    }
    await until(()=>first)
    return first
  }
  async function post(path,body={}) {
    const res = await fetch(url+'/api/'+path,{
      method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},
      body:JSON.stringify(body),signal:AbortSignal.timeout(5000)
    })
    const {result} = await res.json()
    assert.equal(res.status,200,result)
    return result
  }
  try {
    const {sessionId} = await connect()
    assert.equal(await post('session/start'),'accepted')
    let accepted=0, full=0
    const start = performance.now()
    await Promise.all(Array.from({length:count},async (_,i)=>{
      await sleep(Math.max(0,start+i*duration/count-performance.now()))
      const id = 'test-'+i
      const event = {id,type:'COMMENT',source:'simulator',timestamp:Date.now(),
        user:{id,username:'Bot '+i},data:{message:'bakso'}}
      pending.set(id,performance.now())
      const result = await post('simulate',{sessionId,event})
      if (result==='accepted') accepted++
      else {
        assert.equal(result,'full')
        pending.delete(id)
        full++
      }
    }))
    await sleep(Math.max(0,start+duration-performance.now()))
    const elapsed = performance.now()-start
    await until(()=>pending.size===0)
    assert.equal(accepted+full,count)
    assert.equal(latency.length,accepted)
    assert.ok(accepted>=30)
    assert.equal(await post('session/pause'),'accepted')
    await until(()=>last.status==='paused')
    const expected=last
    connections[0].close()
    await until(()=>connections[0].readyState===WebSocket.CLOSED)
    assert.deepEqual(await connect(),expected)
    assert.equal(error,undefined)
    latency.sort((a,b)=>a-b)
    const p95 = latency[Math.ceil(accepted*.95)-1]
    console.log({count,elapsedMs:Math.round(elapsed),requestsPerSec:(1000*count/elapsed).toFixed(2),
      accepted,full,p95Ms:p95.toFixed(2),reconnect:true})
    assert.ok(p95<threshold,'p95 >= 250 ms')
  } finally {
    for(const socket of connections) socket.close()
    await app.close()
  }
}

const runs = await Promise.allSettled([100,500,1000].map(measure))
for (const result of runs) {
  if (result.status==='rejected') {
    console.error(result.reason)
    process.exitCode=1
  }
}
