import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createEvalStore} from '../apps/server/eval-store.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'

const gameId = (process.argv[2] || 'warung-bakso').replace(/[^a-z0-9-]/gi, '') || 'warung-bakso'
const showAll = process.argv.includes('--all')
const modeFilter = showAll ? null : 'tikfinity'
const logsArg = process.argv.find(arg => arg.startsWith('--logs-dir='))
const logsDir = logsArg ? logsArg.slice('--logs-dir='.length) : join(process.cwd(), 'logs')

function readJsonl(file) {
  const p = join(logsDir, file)
  if (!existsSync(p)) return []
  return readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map(l => { try { return JSON.parse(l) } catch { return null } })
    .filter(Boolean)
}

const allChat = readJsonl(`chat-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)
const allSpeech = readJsonl(`speech-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)
const allAnim = readJsonl(`anim-eval-${gameId}.jsonl`).filter(r => !modeFilter || r.mode === modeFilter)

// Deteksi sessionId terakhir dari SQLite atau log JSONL (default hanya sesi terakhir kecuali --all)
let dbSummary = null
let dbImpacts = []
let audience = null
const dbPath = join(process.cwd(), 'data', 'settings.db')
if (existsSync(dbPath)) {
  try {
    const db = new DatabaseSync(dbPath)
    const store = createEvalStore(db)
    const vStore = createViewerStore(db)
    dbSummary = store.latestSession(gameId, modeFilter ?? undefined)
    if (dbSummary) dbImpacts = store.speechImpactByCategory(dbSummary.sessionId)
    audience = vStore.audienceBreakdown(gameId, modeFilter ?? 'tikfinity', showAll ? undefined : dbSummary?.sessionId)
    db.close()
  } catch { /* abaikan jika DB sedang terkunci */ }
}

const latestSessionId = !showAll
  ? (dbSummary?.sessionId || [...allChat, ...allSpeech, ...allAnim].reverse().find(r => r.sessionId)?.sessionId || null)
  : null

const bySession = rows => (latestSessionId ? rows.filter(r => r.sessionId === latestSessionId) : rows)
const chatRows = bySession(allChat)
const speechRows = bySession(allSpeech)
const animRows = bySession(allAnim)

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

const selected = speechRows.filter(r => r.stage === 'selected')
const clips = speechRows.filter(r => r.stage === 'clip_ready')
const shown = speechRows.filter(r => r.stage === 'shown')
const started = speechRows.filter(r => r.stage === 'playback_started')
const finished = speechRows.filter(r => r.stage === 'playback_finished')
const failed = speechRows.filter(r => r.stage === 'playback_failed')
const speechBasis = selected.length ? selected : clips
const uniqueTexts = new Set(speechBasis.map(r => r.text))
const repPct = speechBasis.length ? ((1 - uniqueTexts.size / speechBasis.length) * 100).toFixed(1) : '0.0'
const byCat = {}
const byIntent = {}
for (const r of speechBasis) {
  byCat[r.category || 'NONE'] = (byCat[r.category || 'NONE'] || 0) + 1
  if (r.intent) byIntent[r.intent] = (byIntent[r.intent] || 0) + 1
}

const byAnim = new Map()
const byCam = new Map()
for (const a of animRows) {
  byAnim.set(a.animId, (byAnim.get(a.animId) || 0) + 1)
  byCam.set(a.cameraMode, (byCam.get(a.cameraMode) || 0) + 1)
}

const topMissed = [...missed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8)
const topAnims = [...byAnim.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)

const scopeLabel = showAll ? 'semua sesi' : latestSessionId ? `sesi ${latestSessionId.slice(0, 8)}` : 'sesi historis (belum ada sessionId)'
console.log(`\n=== RAPOR EVALUASI LIVEPLAY (${gameId} · ${modeFilter ?? 'semua mode'} · ${scopeLabel}) ===`)
if (dbSummary && !showAll) {
  console.log(`Suka Resmi : Room TikTok ${dbSummary.totalLikesRoom.toLocaleString('id-ID')} | Diolah Game ${dbSummary.totalLikesSession.toLocaleString('id-ID')} | Rerata Aktif Penonton ${dbSummary.avgActiveSec} dtk`)
}
if (audience) {
  console.log(`Audiens    : Baru ${audience.new} | Kembali ${audience.returning} | Setia ${audience.regular} | Sultan ${audience.sultan}`)
}
console.log(`Funnel     : Join ${joins} | Chat ${Object.values(outcomes).reduce((a, b) => a + b, 0)} (diterima ${outcomes.accepted || 0}, other ${outcomes.other || 0}) | Like ${likes.toLocaleString('id-ID')} | Follow ${follows} | Share ${shares} | Gift ${gifts}`)
console.log(`TTS & Jenuh: Dipilih ${selected.length} | Klip siap ${clips.length} | Unik ${uniqueTexts.size} | Pengulangan ${repPct}%`)
console.log(`Bukti audio browser: Tampil ${shown.length} | Mulai ${started.length} | Selesai ${finished.length} | Gagal ${failed.length}`)
if (clips.length && !started.length) console.log('PERIKSA SUMBER GAME: klip siap tanpa bukti browser memutar; cek URL /game, autoplay, audio dan laporan /api/display.')
if (failed.length) console.log(`Alasan gagal: ${Object.entries(failed.reduce((counts,row)=>({...counts,[row.reason||'unknown']:(counts[row.reason||'unknown']||0)+1}),{})).map(([reason,count])=>`${reason}=${count}`).join(', ')}`)
console.log('Bukti penonton: perlu rekaman siaran dari perangkat kedua yang dicocokkan dengan waktu dan isi ucapan.')
console.log(`CTA Intent : ${Object.entries(byIntent).map(([k, v]) => `${k}=${v}`).join(', ') || 'belum ada'}`)
console.log(`Top Kategori TTS : ${topCats.map(([k, v]) => `${k}(${v})`).join(', ') || '-'}`)
if (dbImpacts.length && !showAll) {
  console.log(`Dampak +20d TTS  : ${dbImpacts.slice(0, 5).map(i => `${i.category}(${i.avgLikes20s} like, ${i.avgChats20s} chat)`).join(' | ')}`)
}
console.log(`Top Animasi 3D   : ${topAnims.map(([k, v]) => `${k}(${v})`).join(', ') || '-'}`)
console.log(`Mode Kamera      : ${[...byCam.entries()].map(([k, v]) => `${k}(${v})`).join(', ') || '-'}`)
console.log(`Top Chat 'other' : ${topMissed.map(([t, n]) => `"${t}"(${n})`).join(', ') || '-'}\n`)
