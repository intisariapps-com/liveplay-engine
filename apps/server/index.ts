import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import staticFiles from '@fastify/static'
import {fileURLToPath} from 'node:url'
import {createSession} from '../../packages/core/index.ts'
import {restaurant} from '../../games/warung-bakso/play.ts'

interface ServerOptions {
  token: string
  clock?: boolean
  requestsPerSecond?: number
}

export function buildServer({token, clock = true, requestsPerSecond = 100}: ServerOptions) {
  if (!token.trim()) throw new Error('Operator token required')
  const app = Fastify({bodyLimit:8192})
  const game = createSession({gameId:'warung-bakso',create:restaurant})
  let expires = 0
  let requests = 0

  app.addHook('onRequest',async (req, reply) => {
    const {origin, host, authorization} = req.headers
    const port = req.raw.socket.localPort
    if ((host !== '127.0.0.1:'+port && host !== 'localhost:'+port)
      || (origin !== undefined && origin !== 'http://'+host)) {
      return reply.code(403).send({result:'forbidden'})
    }
    reply.header('Cache-Control','no-store')
    reply.header('X-Content-Type-Options','nosniff')
    if (req.method !== 'POST') return
    if (authorization !== 'Bearer '+token) return reply.code(401).send({result:'unauthorized'})
    const now = performance.now()
    if (now >= expires) {
      expires = now + 1000
      requests = 0
    }
    if (++requests > requestsPerSecond) return reply.code(429).send({result:'limited'})
  })
  app.setErrorHandler((error,req,reply)=>{
    const status = (error as {statusCode?:number}).statusCode ?? 500
    reply.code(status).send({result:status < 500 ? 'invalid' : 'error'})
  })
  app.register(staticFiles, {
    root:fileURLToPath(new URL('../../dist/', import.meta.url)),
    serve:false
  })
  app.get('/health',async ()=>({result:'ok'}))
  app.get('/',async (req,reply)=>reply.redirect('/dashboard'))
  for (const page of ['dashboard','game']) {
    app.get('/'+page,async (req,reply)=>reply.sendFile(page+'.html'))
    for (const ext of ['.js','.css']) {
      app.get('/'+page+ext,async (req,reply)=>reply.sendFile(page+ext))
    }
  }

  app.register(websocket,{options:{maxPayload:1024}})
  app.register(async routes=>{
    routes.get('/ws',{websocket:true},socket=>{
      socket.on('message',()=>socket.close(1008,'Read only'))
      socket.send(JSON.stringify(game.snapshot()))
    })
  })

  function broadcast() {
    const data = JSON.stringify(game.snapshot())
    for (const client of app.websocketServer.clients) {
      if (client.bufferedAmount > 1024*1024) client.terminate()
      else if (client.readyState === client.OPEN) client.send(data)
    }
  }

  for (const action of ['start','pause','resume','reset'] as const) {
    app.post('/api/session/'+action,async (req,reply)=>{
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)
          || Object.keys(req.body).length) return reply.code(400).send({result:'invalid'})
      if (!game[action]()) return reply.code(409).send({result:game.snapshot().status})
      broadcast()
      return {result:'accepted'}
    })
  }
  app.post<{Body:{sessionId?:string,event?:unknown}}>('/api/simulate',async (req,reply)=>{
    const {sessionId,event} = req.body ?? {}
    if (typeof sessionId !== 'string' || !event) return reply.code(400).send({result:'invalid'})
    const result = game.dispatch(event,sessionId)
    if (result === 'accepted') broadcast()
    if (result === 'invalid') reply.code(400)
    if (['stale','ready','paused','destroyed'].includes(result)) reply.code(409)
    return {result}
  })
  const timer = clock ? setInterval(()=>{ if(game.tick(100)) broadcast() },100).unref() : undefined
  app.addHook('onClose',async ()=>{ clearInterval(timer); game.destroy() })
  return app
}
