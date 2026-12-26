import test from 'node:test'
import assert from 'node:assert/strict'
import {startPreviewRecording} from '../apps/dashboard/recorder.ts'

for (const failure of ['unsupported', 'crop', 'constructor', 'start', 'success', 'cancel']) {
  test(`recorder releases capture and refuses unsafe fallback: ${failure}`, async t => {
    let stopped = 0, started = 0, uploaded = 0
    function mockGlobal(key: string, value: unknown) {
      const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
      Object.defineProperty(globalThis, key, {value, configurable: true})
      t.after(() => { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key) })
    }
    const track = {
      stop() { stopped++ }, addEventListener() {},
      cropTo: failure === 'unsupported' ? undefined : async () => {
        if (failure === 'crop') throw new Error('cannot crop')
      }
    }
    mockGlobal('navigator', {mediaDevices: {getDisplayMedia: async () => ({
      getVideoTracks: () => [track], getTracks: () => [track]
    })}})
    mockGlobal('window', {
      CropTarget: {fromElement: async () => ({})}, setInterval: () => 1, clearInterval: () => {}
    })
    mockGlobal('MediaRecorder', class {
      state = 'inactive'
      ondataavailable?: (event: {data: Blob}) => void
      onstop?: () => void
      static isTypeSupported() { return true }
      constructor() { if (failure === 'constructor') throw new Error('codec') }
      start() { started++; if (failure === 'start') throw new Error('start'); this.state='recording' }
      stop() {
        this.state='inactive'
        this.ondataavailable?.({data:new Blob([new Uint8Array(64)])})
        this.onstop?.()
      }
    })
    const errors: string[] = []
    const result = await startPreviewRecording({iframe: {} as HTMLIFrameElement,
      upload: async () => { uploaded++; return {ok: true} },
      onTick() {}, onFinish({downloadUrl}) { URL.revokeObjectURL(downloadUrl) }, onError: message => errors.push(message)})
    if(failure==='success' || failure==='cancel'){
      assert.ok(result)
      if(failure==='cancel') result.cancel()
      else result.stop()
      result.stop()
      await new Promise(resolve=>setImmediate(resolve))
      assert.equal(uploaded,failure==='success'?1:0)
      assert.equal(stopped,1)
      assert.equal(errors.length,0)
      return
    }
    assert.equal(result, null)
    assert.equal(stopped, 1)
    assert.equal(uploaded, 0)
    assert.equal(errors.length, 1)
    if (failure === 'unsupported' || failure === 'crop') assert.equal(started, 0)
  })
}
