import {execFile} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {TtsProvider, TtsRole, TtsSynthesizeContext} from './tts.ts'

const VOICE_FOR_ROLE: Record<TtsRole, string> = {
  chef: 'id-ID-ArdiNeural',
  customer: 'id-ID-GadisNeural'
}

/**
 * Menghapus file sementara secara aman (fail-soft).
 * Di Windows, callback AbortSignal execFile dapat berjalan sebelum proses anak
 * melepas file handle sehingga rmSync melempar EPERM/EBUSY.
 */
export function safeRemoveTempFile(
  filePath: string,
  removeFn: (path: string, options: {force: boolean}) => void = rmSync
): void {
  try {
    removeFn(filePath, {force: true})
  } catch {
    if (removeFn === rmSync) {
      setTimeout(() => {
        try {
          rmSync(filePath, {force: true})
        } catch {
          // Abaikan jika OS masih mengunci file sementara
        }
      }, 300).unref()
    }
  }
}

/**
 * Mengonversi keluaran MP3 24 kHz mono menjadi 48.000 Hz stereo 128 kbps
 * (identik dengan format warung.mp3 agar bebas artefak resampling di CEF OBS / LIVE Studio).
 * Jika ffmpeg tidak tersedia di sistem, otomatis mengembalikan buffer MP3 asli.
 */
export function transcodeToBroadcastMp3(
  rawMp3: Buffer,
  ffmpegBin = process.env.LIVEPLAY_FFMPEG_BIN || 'ffmpeg',
  signal?: AbortSignal
): Promise<Buffer> {
  const id = randomUUID()
  const inFile = join(tmpdir(), `liveplay-tts-in-${id}.mp3`)
  const outFile = join(tmpdir(), `liveplay-tts-48k-${id}.mp3`)
  try {
    writeFileSync(inFile, rawMp3)
  } catch {
    return Promise.resolve(rawMp3)
  }
  const args = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    inFile,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '128k',
    outFile
  ]
  return new Promise(resolve => {
    execFile(ffmpegBin, args, {signal, windowsHide: true}, err => {
      try {
        if (!err && existsSync(outFile)) {
          const converted = readFileSync(outFile)
          if (converted.length > 0) {
            resolve(converted)
            return
          }
        }
      } catch {
        // Fallback ke MP3 asli
      } finally {
        safeRemoveTempFile(inFile)
        safeRemoveTempFile(outFile)
      }
      resolve(rawMp3)
    })
  })
}

function runEdgeTtsCli(
  pythonBin: string,
  text: string,
  role: TtsRole,
  signal: AbortSignal,
  context?: TtsSynthesizeContext
): Promise<Buffer> {
  const voice = context?.voice && /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9:._-]{2,64}$/.test(context.voice)
    ? context.voice
    : VOICE_FOR_ROLE[role]
  const outFile = join(tmpdir(), `liveplay-tts-${randomUUID()}.mp3`)
  const args = [
    '-m',
    'edge_tts',
    `--voice=${voice}`,
    `--text=${text}`,
    '--no-progress',
    `--write-media=${outFile}`
  ]
  const ratePct = typeof context?.ratePct === 'number' && Number.isFinite(context.ratePct)
    ? Math.max(-25, Math.min(45, Math.round(context.ratePct)))
    : 0
  if (ratePct !== 0) {
    args.push(`--rate=${ratePct > 0 ? '+' : ''}${ratePct}%`)
  }
  const pitchPct = typeof context?.pitchPct === 'number' && Number.isFinite(context.pitchPct)
    ? Math.max(-20, Math.min(20, Math.round(context.pitchPct)))
    : 0
  if (pitchPct !== 0) {
    const hz = Math.max(-30, Math.min(30, pitchPct * 2))
    args.push(`--pitch=${hz > 0 ? '+' : ''}${hz}Hz`)
  }
  return new Promise((resolve, reject) => {
    execFile(pythonBin, args, {signal, windowsHide: true}, async err => {
      let rawData: Buffer | undefined
      try {
        if (err || !existsSync(outFile)) {
          reject(err ?? new Error('Edge TTS output file missing'))
          return
        }
        rawData = readFileSync(outFile)
        if (rawData.length === 0) {
          reject(new Error('Edge TTS returned empty audio'))
          return
        }
      } catch (readErr) {
        reject(readErr)
        return
      } finally {
        safeRemoveTempFile(outFile)
      }
      const normalized = await transcodeToBroadcastMp3(rawData, undefined, signal)
      resolve(normalized)
    })
  })
}

/** Provider Neural TTS natural (id-ID-ArdiNeural & id-ID-GadisNeural) terstandar 48 kHz stereo. */
export function createEdgeTtsProvider(pythonBin = process.env.LIVEPLAY_PYTHON_BIN || 'python'): TtsProvider {
  return {
    id: 'neural-edge',
    synthesize(text, role, signal, context) {
      return runEdgeTtsCli(pythonBin, text, role, signal, context)
    }
  }
}
