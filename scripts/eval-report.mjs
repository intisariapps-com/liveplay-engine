import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

const gameId = (process.argv[2] || 'warung-bakso').replace(/[^a-z0-9-]/gi, '') || 'warung-bakso'
const modeFilter = process.argv.includes('--all') ? null : 'tikfinity'
const logsDir = join(process.cwd(), 'logs')

function readJsonl(file) {
  const p = join(logsDir, file)
  if (!existsSync(p)) return []
  return readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map(l => { try { return JSON.parse(l) } catch { return null } })
    .filter(Boolean)
}

const chatRows = readJsonl(`chat-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)
const speechRows = readJsonl(`speech-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)
const animRows = readJsonl(`anim-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)

// Funnel interaksi
let likes = 0, follows = 0, shares = 0, joins = 0, gifts = 0
const outcomes = {}
const missed = new Map()
for (const c of chatRows) {
  if (!c.kind) {
    outcomes[c.outcome] = (outcomes[c.outcome] || 0) + 1
    if (c.outcome === 'other' && c.text) {
      const t = String(c.text).toLowerCase().trim().slice(0, 40)
      missed.set(t, (missed.get(t) || 0) + 1)
    }
  } else if (c.type === 'LIKE') likes += c.count || 0
  else if (c.type === 'FOLLOW') follows++
  else if (c.type === 'SHARE') shares++
  else if (c.type === 'JOIN') joins++
  else if (c.kind === 'gift') gifts += c.count || 1
}

// Evaluasi TTS & pengulangan
const selected = speechRows.filter(r => r.stage === 'selected')
const clips = speechRows.filter(r => r.stage === 'clip_ready')
const uniqueTexts = new Set(selected.map(r => r.text))
const repPct = selected.length ? ((1 - uniqueTexts.size / selected.length) * 100).toFixed(1) : '0.0'
const byCat = {}
const byIntent = {}
for (const r of selected) {
  byCat[r.category || 'NONE'] = (byCat[r.category || 'NONE'] || 0) + 1
  if (r.intent) byIntent[r.intent] = (byIntent[r.intent] || 0) + 1
}

// Top animasi & kamera
const byAnim = new Map()
const byCam = new Map()
for (const a of animRows) {
  byAnim.set(a.animId, (byAnim.get(a.animId) || 0) + 1)
  byCam.set(a.cameraMode, (byCam.get(a.cameraMode) || 0) + 1)
}

const topMissed = [...missed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8)
const topAnims = [...byAnim.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)

console.log(`\n=== RAPOR EVALUASI LIVEPLAY (${gameId} · mode: ${modeFilter ?? 'semua'}) ===`)
console.log(`Funnel     : Join ${joins} | Chat ${Object.values(outcomes).reduce((a, b) => a + b, 0)} (diterima ${outcomes.accepted || 0}, other ${outcomes.other || 0}) | Like ${likes.toLocaleString('id-ID')} | Follow ${follows} | Share ${shares} | Gift ${gifts}`)
console.log(`TTS & Jenuh: Dipilih ${selected.length} | Klip siap ${clips.length} | Unik ${uniqueTexts.size} | Pengulangan ${repPct}%`)
console.log(`CTA Intent : ${Object.entries(byIntent).map(([k, v]) => `${k}=${v}`).join(', ') || 'belum ada'}`)
console.log(`Top Kategori TTS : ${topCats.map(([k, v]) => `${k}(${v})`).join(', ') || '-'}`)
console.log(`Top Animasi 3D   : ${topAnims.map(([k, v]) => `${k}(${v})`).join(', ') || 'belum terekam (mulai aktif pasca-update)'}`)
console.log(`Mode Kamera      : ${[...byCam.entries()].map(([k, v]) => `${k}(${v})`).join(', ') || '-'}`)
console.log(`Top Chat 'other' : ${topMissed.map(([t, n]) => `"${t}"(${n})`).join(', ') || '-'}\n`)
