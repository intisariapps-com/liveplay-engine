export type RecordingHandle = {
  stop(): void
  cancel(): void
}

export type StartRecordingParams = {
  iframe: HTMLIFrameElement
  maxDurationSec?: number
  upload(blob: Blob): Promise<{ok: boolean; path?: string}>
  onTick(remainingSec: number): void
  onFinish(info: {savedPath?: string; downloadUrl: string; sizeKb: number}): void
  onError(message: string): void
}

type CropTargetStatic = {
  fromElement(el: Element): Promise<unknown>
}

function pickMimeType(): string {
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  if (typeof MediaRecorder === 'undefined') return 'video/webm'
  return candidates.find(m => MediaRecorder.isTypeSupported(m)) ?? 'video/webm'
}

export async function startPreviewRecording({
  iframe,
  maxDurationSec = 20,
  upload,
  onTick,
  onFinish,
  onError
}: StartRecordingParams): Promise<RecordingHandle | null> {
  if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
    onError('Browser ini tidak mendukung perekaman layar WebM.')
    return null
  }

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: {frameRate: 30},
      audio: true,
      preferCurrentTab: true
    } as DisplayMediaStreamOptions)
  } catch {
    onError('Perekaman dibatalkan.')
    return null
  }

  const [videoTrack] = stream.getVideoTracks()
  const cropApi = (window as unknown as {CropTarget?: CropTargetStatic}).CropTarget
  const croppable = videoTrack as MediaStreamTrack & {cropTo?: (target: unknown) => Promise<void>}
  try {
    if (!cropApi || typeof croppable?.cropTo !== 'function') throw new Error('Region Capture unavailable')
    const target = await cropApi.fromElement(iframe)
    await croppable.cropTo(target)
  } catch {
    for (const track of stream.getTracks()) track.stop()
    onError('Tidak bisa memotong pratinjau. Pilih tab Dashboard di browser yang mendukung Region Capture.')
    return null
  }

  const chunks: BlobPart[] = []
  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(stream, {mimeType: pickMimeType()})
  } catch {
    for (const track of stream.getTracks()) track.stop()
    onError('Browser gagal menyiapkan perekam WebM.')
    return null
  }
  let remaining = maxDurationSec
  let stopped = false
  let failed = false

  onTick(remaining)
  const countdown = window.setInterval(() => {
    remaining = Math.max(0, remaining - 1)
    onTick(remaining)
    if (remaining <= 0) finishStop()
  }, 1000)

  function cleanupTracks() {
    window.clearInterval(countdown)
    for (const track of stream.getTracks()) track.stop()
  }

  function finishStop() {
    if (stopped) return
    stopped = true
    window.clearInterval(countdown)
    if (recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      cleanupTracks()
    }
  }

  videoTrack?.addEventListener('ended', finishStop)
  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }
  recorder.onerror = () => {
    failed = true
    cleanupTracks()
    onError('Gagal merekam video pratinjau.')
  }
  recorder.onstop = async () => {
    cleanupTracks()
    if (failed) return
    const blob = new Blob(chunks, {type: 'video/webm'})
    if (blob.size < 32) {
      onError('Rekaman terlalu pendek atau kosong.')
      return
    }
    const downloadUrl = URL.createObjectURL(blob)
    const sizeKb = Math.max(1, Math.round(blob.size / 1024))
    try {
      const res = await upload(blob)
      onFinish({savedPath: res.ok ? res.path : undefined, downloadUrl, sizeKb})
    } catch {
      onFinish({downloadUrl, sizeKb})
    }
  }

  try {
    recorder.start(500)
  } catch {
    failed = true
    cleanupTracks()
    onError('Gagal memulai perekaman pratinjau.')
    return null
  }
  return {stop: finishStop, cancel() { failed = true; finishStop() }}
}
