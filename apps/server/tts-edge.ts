import {execFile} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {existsSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {TtsProvider, TtsRole} from './tts.ts'

const VOICE_FOR_ROLE: Record<TtsRole, {voice: string; rate: string; pitch: string}> = {
  chef: {voice: 'id-ID-ArdiNeural', rate: '+4%', pitch: '-2Hz'},
  customer: {voice: 'id-ID-GadisNeural', rate: '+6%', pitch: '+4Hz'}
}

function runEdgeTtsCli(
  pythonBin: string,
  text: string,
  role: TtsRole,
  signal: AbortSignal
): Promise<Buffer> {
  const cfg = VOICE_FOR_ROLE[role]
  const outFile = join(tmpdir(), `liveplay-tts-${randomUUID()}.mp3`)
  const args = [
    '-m',
    'edge_tts',
    `--voice=${cfg.voice}`,
    `--rate=${cfg.rate}`,
    `--pitch=${cfg.pitch}`,
    `--text=${text}`,
    '--no-progress',
    `--write-media=${outFile}`
  ]
  return new Promise((resolve, reject) => {
    execFile(pythonBin, args, {signal, windowsHide: true}, err => {
      try {
        if (err || !existsSync(outFile)) {
          reject(err ?? new Error('Edge TTS output file missing'))
          return
        }
        const data = readFileSync(outFile)
        if (data.length === 0) {
          reject(new Error('Edge TTS returned empty audio'))
          return
        }
        resolve(data)
      } catch (readErr) {
        reject(readErr)
      } finally {
        rmSync(outFile, {force: true})
      }
    })
  })
}

/** Provider Neural TTS cepat berbasis Edge Neural (id-ID-ArdiNeural & id-ID-GadisNeural) tanpa API key. */
export function createEdgeTtsProvider(pythonBin = process.env.LIVEPLAY_PYTHON_BIN || 'python'): TtsProvider {
  return {
    id: 'neural-edge',
    synthesize(text, role, signal) {
      return runEdgeTtsCli(pythonBin, text, role, signal)
    }
  }
}
