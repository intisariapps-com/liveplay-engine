import type {ServerResponse} from 'node:http'
import type {FastifyInstance, FastifyReply, FastifyRequest} from 'fastify'

async function authorize(request: FastifyRequest, reply: FastifyReply, key: string, supplied: string | undefined) {
  const address = request.raw.socket.remoteAddress
  const loopback = address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
  const host = request.headers.host
  const origin = request.headers.origin
  const sameOrigin = !origin || origin === `http://${host}` || origin === `https://${host}`
  if (!loopback || !sameOrigin || request.headers['x-forwarded-proto'] || request.headers['cf-connecting-ip'] || supplied !== key) {
    reply.code(403).send({result:'forbidden'})
  }
}

export function registerDashboardDevReload(app: FastifyInstance, key: string) {
  const clients = new Set<ServerResponse>()
  app.addHook('preClose', async () => {
    for (const stream of clients) stream.end()
    clients.clear()
  })
  app.get<{Querystring:{key?:string}}>('/api/dev/dashboard-events', {
    preHandler: (request, reply) => authorize(request, reply, key, request.query.key)
  }, (_request, reply) => {
    reply.hijack()
    const stream = reply.raw
    stream.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    })
    stream.write(': connected\n\n')
    clients.add(stream)
    const keepAlive = setInterval(() => stream.write(': keep-alive\n\n'), 20_000)
    stream.on('close', () => {
      clearInterval(keepAlive)
      clients.delete(stream)
    })
  })
  app.post('/api/dev/dashboard-reload', {
    preHandler: (request, reply) => authorize(request, reply, key, request.headers.authorization?.replace(/^Bearer\s+/i, ''))
  }, async () => {
    for (const stream of clients) stream.write('event: reload\ndata: dashboard\n\n')
    return {result:'accepted', clients:clients.size}
  })
  app.get('/dashboard-dev.js', async (_request, reply) => reply.sendFile('dashboard-dev.js'))
}
