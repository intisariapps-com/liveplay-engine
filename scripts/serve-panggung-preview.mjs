import './build-panggung-preview.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

const root = 'recordings/panggung-tanya/stage-preview'
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/panggung-preview.js', ['panggung-preview.js', 'text/javascript; charset=utf-8']],
  ['/panggung-preview.css', ['panggung-preview.css', 'text/css; charset=utf-8']]
])

const server = createServer(async (req, reply) => {
  const file = files.get(req.url ?? '')
  if (!file) {
    reply.writeHead(404).end()
    return
  }
  try {
    const content = await readFile(join(root, file[0]))
    reply.writeHead(200, {'Content-Type': file[1], 'Cache-Control': 'no-store'}).end(content)
  } catch {
    reply.writeHead(500).end()
  }
})

server.listen(0, '127.0.0.1', () => {
  const address = server.address()
  if (typeof address === 'object' && address) {
    console.log(`Buka pratinjau Panggung Tanya: http://127.0.0.1:${address.port}/`)
  }
})
