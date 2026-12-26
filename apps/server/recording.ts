import {mkdirSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {isValidGameId} from '../../games/registry.ts'

export const MAX_RECORDING_BYTES = 25 * 1024 * 1024
const MAX_ARCHIVED_CLIPS = 5
let lastArchiveTime = 0

/** Memeriksa signature EBML dan batas ukuran; bukan decoder WebM. */
export function isWebmBuffer(value: unknown): value is Buffer {
  if (!Buffer.isBuffer(value)) return false
  if (value.length < 32 || value.length > MAX_RECORDING_BYTES) return false
  return value[0] === 0x1a && value[1] === 0x45 && value[2] === 0xdf && value[3] === 0xa3
}

export function saveEvaluationRecording(recordingsDir: string, gameId: string, data: Buffer) {
  if (!isValidGameId(gameId)) throw new Error(`Invalid gameId "${gameId}"`)
  const dir = join(recordingsDir, gameId)
  mkdirSync(dir, {recursive: true})

  const latestPath = join(dir, 'latest-eval.webm')
  lastArchiveTime = Math.max(Date.now(), lastArchiveTime + 1)
  const stamp = new Date(lastArchiveTime).toISOString().replace(/[:.]/g, '-')
  const archivePath = join(dir, `eval-${stamp}.webm`)

  writeFileSync(latestPath, data)
  writeFileSync(archivePath, data)

  const archives = readdirSync(dir)
    .filter(name => /^eval-.*\.webm$/.test(name))
    .sort()
  while (archives.length > MAX_ARCHIVED_CLIPS) {
    const oldest = archives.shift()
    if (oldest) rmSync(join(dir, oldest), {force: true})
  }

  return {
    relativePath: `recordings/${gameId}/latest-eval.webm`,
    bytes: data.length
  }
}
