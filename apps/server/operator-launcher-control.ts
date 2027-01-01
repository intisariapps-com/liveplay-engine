import {createServer, type Server} from 'node:net'

const PIPE_NAME = /^\\\\\.\\pipe\\LivePlay-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Membuka kanal bernama per-run untuk shutdown teratur dari launcher Windows milik pengguna yang sama. */
export function createOperatorShutdownPipe(pipeName: string, stop: () => void): Server {
  if (process.platform !== 'win32' || !PIPE_NAME.test(pipeName)) {
    throw new Error('Nama pipe launcher Windows tidak valid')
  }
  let requested = false
  const server = createServer(socket => {
    socket.setEncoding('utf8')
    let message = ''
    socket.on('data', chunk => {
      message += chunk
      if (message.length > 32) socket.destroy()
    })
    socket.once('end', () => {
      if (!requested && message === 'shutdown\n') {
        requested = true
        stop()
      }
    })
  })
  server.listen(pipeName)
  return server
}
