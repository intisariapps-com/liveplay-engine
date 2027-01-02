import type {DatabaseSync} from 'node:sqlite'
import type {ReputationStatus} from '../../games/warung-bakso/viewer-store.ts'

export type VoiceRuleCode =
  | 'WELCOME_BACK'
  | 'COMEBACK'
  | 'RANK_UP'
  | 'RIVALRY_ALERT'
  | 'HAPPY_HOUR'
  | 'TROLL_TAG'
  | 'ANTI_SPAM'
  | 'NIGHT_CONTEXT'

export type VoiceRuleContext = {
  gameId: string
  userId: string
  username: string
  daysSinceLastVisit?: number
  visits?: number
  rankUpTitle?: string
  rivalUsername?: string
  happyHourActive?: boolean
  reputationStatus?: ReputationStatus
  trollCount?: number
  spamTriggered?: boolean
  nowMs?: number
}

export type VoiceRuleResult = {
  ruleCode: VoiceRuleCode
  priority: number
  text: string
}

const NIGHT_CONTEXT_VARIANTS: readonly string[] = [
  'Halo tim begadang {username}! Mantap masih melek menemani siaran malam ini!',
  'Wah {username} masih on jam segini! Salam tim malam, yuk ikut ramaikan arena!',
  'Mantap {username}, pejuang malam hadir! Jangan lupa minum air biar tetap segar!',
  'Eh ada {username} di shift malam! Suasana makin seru nih ditemani tim begadang!',
  'Selamat malam {username}! Keren banget masih semangat mampir di siaran malam ini!',
  'Tim ronda malam kedatangan {username}! Siap-siap seru-seruan bareng warga!',
  'Halo {username}, masih kuat melek ya! Yuk santai sambil lihat keseruan di layar!',
  'Asyik, {username} ikutan ronda malam! Semoga malam ini makin rame dan bikin ketawa!'
]

const NIGHT_USER_COOLDOWN_MS = 15 * 60_000

const DEFAULT_RULES: readonly {code: VoiceRuleCode; threshold: number; cooldownSec: number; priority: number; template: string}[] = [
  {code: 'COMEBACK', threshold: 3, cooldownSec: 180, priority: 90, template: 'Wah lama tidak mampir {username}! Senang banget lihat kamu balik meramaikan lagi!'},
  {code: 'RANK_UP', threshold: 1, cooldownSec: 90, priority: 85, template: 'Keren banget {username}! Resmi naik gelar jadi {rank}, makin mantap di arena!'},
  {code: 'RIVALRY_ALERT', threshold: 1, cooldownSec: 75, priority: 80, template: 'Seru nih! {username} dan {rival} lagi kejar-kejaran, warga siap-siap sorak!'},
  {code: 'HAPPY_HOUR', threshold: 1, cooldownSec: 120, priority: 75, template: 'Suasana makin meriah! Mode jam ramai aktif, yuk ikut interaksi bareng di komentar!'},
  {code: 'TROLL_TAG', threshold: 3, cooldownSec: 90, priority: 70, template: 'Hahaha {username} jahil lagi nih, warga langsung waspada sama aksi kocaknya!'},
  {code: 'ANTI_SPAM', threshold: 1, cooldownSec: 45, priority: 65, template: 'Santai dulu {username}, tarik napas sebentar biar antrean komentar tetap seru!'},
  {code: 'NIGHT_CONTEXT', threshold: 1, cooldownSec: 900, priority: 50, template: NIGHT_CONTEXT_VARIANTS[0]}
]

const FORBIDDEN_HARD_SELL = /\b(?:wajib|harus)\s+(?:gift|koin|kirim|bayar)\b/i

function isWibNight(nowMs: number): boolean {
  const wibHour = new Date(nowMs + 7 * 3600_000).getUTCHours()
  return wibHour >= 23 || wibHour < 4
}

function renderTemplate(tpl: string, ctx: VoiceRuleContext): string {
  const safeName = ctx.username.replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 18) || 'Sobat'
  const safeRival = (ctx.rivalUsername ?? 'lawan').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 18) || 'lawan'
  const out = tpl
    .replace(/\{username\}/g, safeName)
    .replace(/\{rank\}/g, ctx.rankUpTitle || 'Senior')
    .replace(/\{rival\}/g, safeRival)
    .replace(/\s{2,}/g, ' ')
    .trim()
  return FORBIDDEN_HARD_SELL.test(out) ? `Halo ${safeName}, selamat menikmati permainan!` : out
}

/**
 * Mesin Evaluasi Voice Rule Universal Blueprint v2 (`S27`):
 * - Berbasis tabel SQLite `voice_rules` per `game_id` dengan cooldown per-aturan & per-penonton.
 * - 100% FYP-Safe (bebas nada paksaan gift/koin).
 */
export function createVoiceRuleEngine(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS voice_rules (
      game_id TEXT NOT NULL, rule_code TEXT NOT NULL, threshold INTEGER NOT NULL DEFAULT 1,
      cooldown_sec INTEGER NOT NULL DEFAULT 60, priority INTEGER NOT NULL DEFAULT 50,
      enabled INTEGER NOT NULL DEFAULT 1, template TEXT NOT NULL,
      PRIMARY KEY(game_id,rule_code)
    );
    UPDATE voice_rules SET enabled=0 WHERE rule_code='WELCOME_BACK';
  `)
  const seedStmt = db.prepare(`
    INSERT OR IGNORE INTO voice_rules(game_id, rule_code, threshold, cooldown_sec, priority, enabled, template)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `)
  const seededGames = new Set<string>()
  const lastFired = new Map<string, number>()
  let nightCursor = 0

  function ensureGameSeeded(gameId: string) {
    if (seededGames.has(gameId)) return
    db.exec('BEGIN')
    try {
      for (const r of DEFAULT_RULES) {
        seedStmt.run(gameId, r.code, r.threshold, r.cooldownSec, r.priority, r.template)
      }
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    seededGames.add(gameId)
  }

  function evaluate(ctx: VoiceRuleContext): VoiceRuleResult | null {
    ensureGameSeeded(ctx.gameId)
    const now = ctx.nowMs ?? Date.now()
    const rows = db.prepare(
      `SELECT rule_code AS code, threshold, cooldown_sec AS cooldownSec, priority, template
       FROM voice_rules WHERE game_id=? AND enabled=1 ORDER BY priority DESC`
    ).all(ctx.gameId) as Array<{code: VoiceRuleCode; threshold: number; cooldownSec: number; priority: number; template: string}>

    for (const r of rows) {
      const key = `${ctx.gameId}:${r.code}:${ctx.userId}`
      const prev = lastFired.get(key) ?? -Infinity
      const effectiveCooldownMs = r.code === 'NIGHT_CONTEXT'
        ? Math.max(r.cooldownSec * 1000, NIGHT_USER_COOLDOWN_MS)
        : r.cooldownSec * 1000
      if (now - prev < effectiveCooldownMs) continue

      let matched = false
      if (r.code === 'COMEBACK') matched = (ctx.daysSinceLastVisit ?? 0) >= r.threshold
      else if (r.code === 'RANK_UP') matched = Boolean(ctx.rankUpTitle)
      else if (r.code === 'RIVALRY_ALERT') matched = Boolean(ctx.rivalUsername)
      else if (r.code === 'HAPPY_HOUR') matched = Boolean(ctx.happyHourActive)
      else if (r.code === 'TROLL_TAG') matched = (ctx.trollCount ?? 0) >= r.threshold
      else if (r.code === 'ANTI_SPAM') matched = Boolean(ctx.spamTriggered)
      else if (r.code === 'NIGHT_CONTEXT') matched = isWibNight(now)

      if (matched) {
        lastFired.set(key, now)
        const tpl = r.code === 'NIGHT_CONTEXT'
          ? NIGHT_CONTEXT_VARIANTS[(nightCursor++) % NIGHT_CONTEXT_VARIANTS.length]
          : r.template
        return {ruleCode: r.code, priority: r.priority, text: renderTemplate(tpl, ctx)}
      }
    }
    return null
  }

  return {evaluate, ensureGameSeeded}
}

export type VoiceRuleEngine = ReturnType<typeof createVoiceRuleEngine>
