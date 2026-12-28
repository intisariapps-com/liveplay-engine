import assert from 'node:assert/strict'
import test from 'node:test'
import {
  FALLBACK_STREAMDECK_PORTS,
  createStreamDeckClient,
  discoverStreamDeckPorts,
  encodeSocketIoEvent,
  parseSocketIoPacket,
  type MinimalSocket
} from '../apps/server/live-studio-streamdeck.ts'
import {createLiveStudioController} from '../apps/server/live-studio.ts'

class MockSocket implements MinimalSocket {
  readyState = 0
  sent: string[] = []
  closed = false
  onopen: (() => void) | null = null
  onmessage: ((ev: {data: unknown}) => void) | null = null
  onerror: ((ev: unknown) => void) | null = null
  onclose: (() => void) | null = null
  private responder: (raw: string, sock: MockSocket) => void

  constructor(responder: (raw: string, sock: MockSocket) => void, openDelayMs = 2) {
    this.responder = responder
    setTimeout(() => {
      if (this.closed) return
      this.readyState = 1
      this.onopen?.()
    }, openDelayMs)
  }

  send(data: string) {
    this.sent.push(data)
    setTimeout(() => {
      if (!this.closed) this.responder(data, this)
    }, 1)
  }

  emitServer(raw: string) {
    if (!this.closed) this.onmessage?.({data: raw})
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.readyState = 3
    this.onclose?.()
  }
}

test('S19.5 framing Engine.IO/Socket.IO v4 mem-parse handshake, ping, dan event stream_deck dengan akurat', () => {
  assert.deepEqual(parseSocketIoPacket('0{"sid":"abc"}'), {type: 'eio_open'})
  assert.deepEqual(parseSocketIoPacket('2'), {type: 'ping'})
  assert.deepEqual(parseSocketIoPacket('40{"sid":"xyz"}'), {type: 'sio_connect'})
  assert.deepEqual(
    parseSocketIoPacket('42["stream_deck/sync_settings",{"stream_status":2}]'),
    {type: 'event', event: 'stream_deck/sync_settings', payload: {stream_status: 2}}
  )
  assert.equal(encodeSocketIoEvent('stream_deck/join_room'), '42["stream_deck/join_room"]')
  assert.equal(
    encodeSocketIoEvent('stream_deck/action_emit', '{"action":"x"}'),
    '42["stream_deck/action_emit","{\\"action\\":\\"x\\"}"]'
  )
})

test('S19.5 discoverStreamDeckPorts menggabungkan port proses aktif terlebih dahulu lalu fallback unik', async () => {
  const ports = await discoverStreamDeckPorts(async () => ({
    code: 0,
    stdout: '45123\r\n28189\r\n45123\r\ninvalid\r\n',
    stderr: ''
  }))
  assert.equal(ports[0], 45123)
  assert.equal(ports[1], 28189)
  assert.ok(ports.includes(FALLBACK_STREAMDECK_PORTS[1]))
  assert.equal(new Set(ports).size, ports.length)
})

test('S19.5 checkStatus read-only membaca stream_status tanpa pernah mengirim livestartend', async () => {
  const sockets: MockSocket[] = []
  const client = createStreamDeckClient({
    ports: [28189],
    connectTimeoutMs: 200,
    wsFactory: () => {
      const sock = new MockSocket((raw, s) => {
        if (raw === '40') s.emitServer('40{"sid":"1"}')
        if (raw.includes('stream_deck/sync_settings')) {
          s.emitServer('42["stream_deck/sync_settings","{\\"stream_status\\":2}"]')
        }
      })
      sock.onopen = null
      sockets.push(sock)
      setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
      return sock
    }
  })

  const status = await client.checkStatus()
  assert.equal(status.available, true)
  assert.equal(status.port, 28189)
  assert.equal(status.streamStatus, 2)
  assert.equal(status.label, 'live')
  assert.equal(sockets[0].sent.some(m => m.includes('livestartend')), false)
})

test('S19.5 endLive anti-toggle: saat stream_status === 0 TIDAK pernah mengirim livestartend', async () => {
  const sentAll: string[] = []
  const client = createStreamDeckClient({
    ports: [28189],
    connectTimeoutMs: 200,
    pollIntervalMs: 15,
    verifyTimeoutMs: 200,
    wsFactory: () => {
      const sock = new MockSocket((raw, s) => {
        sentAll.push(raw)
        if (raw === '40') s.emitServer('40{"sid":"1"}')
        if (raw.includes('stream_deck/sync_settings')) {
          s.emitServer('42["stream_deck/sync_settings",{"stream_status":0}]')
        }
      })
      setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
      return sock
    }
  })

  const res = await client.endLive()
  assert.equal(res.ok, true)
  assert.equal(res.alreadyOffline, true)
  assert.equal(res.streamStatus, 0)
  assert.equal(sentAll.some(m => m.includes('livestartend')), false)
})

test('P18 endLive gagal-aman saat paused dan tidak mengirim toggle', async () => {
  let actionCount = 0
  const client = createStreamDeckClient({
    ports: [28189], connectTimeoutMs: 200, verifyTimeoutMs: 100,
    wsFactory: () => {
      const sock = new MockSocket((raw, s) => {
        if (raw === '40') s.emitServer('40{"sid":"1"}')
        if (raw.includes('stream_deck/sync_settings')) {
          s.emitServer('42["stream_deck/sync_settings",{"stream_status":1}]')
        }
        if (raw.includes('com.tiktok.livestudio.livestartend')) actionCount++
      })
      setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
      return sock
    }
  })

  const result = await client.endLive()
  assert.equal(result.ok, false)
  assert.equal(result.streamStatus, 1)
  assert.equal(actionCount, 0)
})

test('S19.5 endLive saat live mengirim livestartend tepat 1 kali dan memverifikasi offline (stream_status === 0)', async () => {
  let currentStatus = 2
  let actionCount = 0
  const client = createStreamDeckClient({
    ports: [28189],
    connectTimeoutMs: 200,
    pollIntervalMs: 15,
    verifyTimeoutMs: 400,
    wsFactory: () => {
      const sock = new MockSocket((raw, s) => {
        if (raw === '40') s.emitServer('40{"sid":"1"}')
        if (raw.includes('stream_deck/sync_settings')) {
          s.emitServer(`42["stream_deck/sync_settings",{"stream_status":${currentStatus}}]`)
        }
        if (raw.includes('com.tiktok.livestudio.livestartend')) {
          actionCount++
          const parsed = parseSocketIoPacket(raw)
          const body = parsed?.type === 'event' ? JSON.parse(String(parsed.payload)) : {}
          currentStatus = 0
          s.emitServer(`42["stream_deck/${body.context}","{\\"code\\":0}"]`)
        }
      })
      setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
      return sock
    }
  })

  const res = await client.endLive()
  assert.equal(res.ok, true)
  assert.equal(res.alreadyOffline, false)
  assert.equal(res.streamStatus, 0)
  assert.equal(actionCount, 1)
})

test('S19.5 startLive hanya toggle dari offline dan menunggu verifikasi live', async () => {
  let currentStatus = 0
  let actionCount = 0
  const client = createStreamDeckClient({
    ports: [28189], connectTimeoutMs: 200, pollIntervalMs: 15, verifyTimeoutMs: 400,
    wsFactory: () => {
      const sock = new MockSocket((raw, s) => {
        if (raw === '40') s.emitServer('40{"sid":"1"}')
        if (raw.includes('stream_deck/sync_settings')) {
          s.emitServer(`42["stream_deck/sync_settings",{"stream_status":${currentStatus}}]`)
        }
        if (raw.includes('com.tiktok.livestudio.livestartend')) {
          actionCount++
          const packet = parseSocketIoPacket(raw)
          const body = packet.type === 'event' ? JSON.parse(String(packet.payload)) : {}
          currentStatus = 2
          s.emitServer(`42["stream_deck/${body.context}","{\\"code\\":0}"]`)
        }
      })
      setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
      return sock
    }
  })
  const startLive = (client as unknown as {startLive(): Promise<{ok:boolean;alreadyLive:boolean;streamStatus?:number}>}).startLive
  const result = await startLive.call(client)
  assert.equal(result.ok, true)
  assert.equal(result.alreadyLive, false)
  assert.equal(result.streamStatus, 2)
  assert.equal(actionCount, 1)
})

test('S19.5 startLive tidak toggle saat sudah live atau status paused', async () => {
  for (const initialStatus of [1, 2]) {
    let actionCount = 0
    const client = createStreamDeckClient({
      ports: [28189], connectTimeoutMs: 200, pollIntervalMs: 15, verifyTimeoutMs: 120,
      wsFactory: () => {
        const sock = new MockSocket((raw, s) => {
          if (raw === '40') s.emitServer('40{"sid":"1"}')
          if (raw.includes('stream_deck/sync_settings')) {
            s.emitServer(`42["stream_deck/sync_settings",{"stream_status":${initialStatus}}]`)
          }
          if (raw.includes('com.tiktok.livestudio.livestartend')) actionCount++
        })
        setTimeout(() => sock.emitServer('0{"sid":"eio"}'), 4)
        return sock
      }
    })
    const startLive = (client as unknown as {startLive(): Promise<{ok:boolean;alreadyLive:boolean}>}).startLive
    const result = await startLive.call(client)
    assert.equal(actionCount, 0)
    assert.equal(result.alreadyLive, initialStatus === 2)
    assert.equal(result.ok, initialStatus === 2)
  }
})

test('S19.5 createLiveStudioController start LIVE tidak menjalankan taskkill atau menutup Studio', async () => {
  const commands: string[] = []
  const ctrl = createLiveStudioController({
    platform:'win32', closeApp:true,
    streamDeck:{
      async checkStatus() { return {available:true,port:28189,streamStatus:0,label:'offline'} },
      async endLive() { throw new Error('start tidak boleh memanggil endLive') },
      async startLive() {
        return {ok:true,available:true,port:28189,alreadyLive:false,streamStatus:2,detail:'live verified'}
      }
    },
    runner:async cmd => { commands.push(cmd); return {code:0,stdout:'',stderr:''} }
  })
  const result = await ctrl.start?.()
  assert.ok(result)
  assert.equal(result.ok,true)
  assert.equal(result.streamStatus,2)
  assert.deepEqual(commands,[])
})

test('S19.5 createLiveStudioController menjalankan 2-tahap (End LIVE resmi -> taskkill sopan tanpa /F)', async () => {
  const cmds: {cmd: string; args: string[]}[] = []
  const ctrl = createLiveStudioController({
    platform: 'win32',
    streamDeck: {
      async checkStatus() {
        return {available: true, port: 28189, streamStatus: 2, label: 'live'}
      },
      async endLive() {
        return {ok: true, available: true, port: 28189, alreadyOffline: false, streamStatus: 0, detail: 'Siaran terverifikasi offline.'}
      },
      async startLive() { return {ok:false,available:true,alreadyLive:false,detail:'not used'} }
    },
    runner: async (cmd, args) => {
      cmds.push({cmd, args})
      return {code: 0, stdout: 'SUCCESS', stderr: ''}
    }
  })

  const st = await ctrl.status?.()
  assert.equal(st?.available, true)
  assert.equal(st?.label, 'live')

  const res = await ctrl.stop()
  assert.equal(res.ok, true)
  assert.equal(res.status, 'stopped')
  assert.equal(res.method, 'streamdeck+close')
  assert.equal(cmds.length, 1)
  assert.deepEqual(cmds[0].args, ['/IM', 'TikTok LIVE Studio.exe'])
})
