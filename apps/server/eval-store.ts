import type {DatabaseSync} from 'node:sqlite'

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000
const IMPACT_WINDOW_MS = 20_000

export type EvalSessionSummary = {
  sessionId: string
  gameId: string
  mode: 'simulator' | 'tikfinity'
  startedAt: number
  updatedAt: number
  totalLikesRoom: number
  totalLikesSession: number
  totalChats: number
  acceptedChats: number
  otherChats: number
  joins: number
  follows: number
  shares: number
  gifts: number
  ttsClips: number
  animEvents: number
  avgActiveSec: number
}

export type SpeechCategoryImpact = {
  category: string
  clips: number
  avgLikes20s: number
  avgChats20s: number
  follows20s: number
}

type ActiveSpeechWindow = {
  id: number
  sessionId: string
  emittedAt: number
}

/**
 * Database evaluasi lokal anonim (SQLite, retensi 30 hari):
 * - Memisahkan `totalLikesRoom` resmi TikTok vs `totalLikesSession` game.
 * - Menghitung dampak +20 detik pasca ucapan TTS per kategori (`eval_speech_impact`).
 * - Menghitung rerata durasi aktif penonton per sesi secara anonim (userId hanya di RAM).
 */
export function createEvalStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS eval_session_summary (
      session_id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      total_likes_room INTEGER NOT NULL DEFAULT 0,
      total_likes_session INTEGER NOT NULL DEFAULT 0,
      total_chats INTEGER NOT NULL DEFAULT 0,
      accepted_chats INTEGER NOT NULL DEFAULT 0,
      other_chats INTEGER NOT NULL DEFAULT 0,
      joins INTEGER NOT NULL DEFAULT 0,
      follows INTEGER NOT NULL DEFAULT 0,
      shares INTEGER NOT NULL DEFAULT 0,
      gifts INTEGER NOT NULL DEFAULT 0,
      tts_clips INTEGER NOT NULL DEFAULT 0,
      anim_events INTEGER NOT NULL DEFAULT 0,
      avg_active_sec REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS eval_speech_impact (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      category TEXT NOT NULL,
      emitted_at INTEGER NOT NULL,
      likes_20s INTEGER NOT NULL DEFAULT 0,
      chats_20s INTEGER NOT NULL DEFAULT 0,
      follows_20s INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS eval_summary_game_mode ON eval_session_summary(game_id, mode, updated_at);
    CREATE INDEX IF NOT EXISTS eval_impact_session ON eval_speech_impact(session_id, category);
  `)

  const activeWindows: ActiveSpeechWindow[] = []
  const sessionUsers = new Map<string, Map<string, {first: number; last: number}>>()
  let lastPrune = 0

  function pruneOld(now: number) {
    if (now - lastPrune < 6 * 60 * 60 * 1000) return
    lastPrune = now
    const cutoff = now - RETENTION_MS
    db.prepare('DELETE FROM eval_session_summary WHERE updated_at < ?').run(cutoff)
    db.prepare('DELETE FROM eval_speech_impact WHERE emitted_at < ?').run(cutoff)
  }

  function ensureSession(sessionId: string, gameId: string, mode: 'simulator' | 'tikfinity', now: number) {
    if (!sessionId) return
    db.prepare(`
      INSERT OR IGNORE INTO eval_session_summary (session_id, game_id, mode, started_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(sessionId, gameId, mode, now, now)
    pruneOld(now)
  }

  function trackUserSpan(sessionId: string, userId: string | undefined, now: number) {
    if (!sessionId || !userId) return
    let map = sessionUsers.get(sessionId)
    if (!map) {
      map = new Map()
      sessionUsers.set(sessionId, map)
      if (sessionUsers.size > 8) {
        const oldest = sessionUsers.keys().next().value
        if (oldest) sessionUsers.delete(oldest)
      }
    }
    const prev = map.get(userId)
    if (!prev) map.set(userId, {first: now, last: now})
    else if (now > prev.last) prev.last = now
    let sumSec = 0
    let multiCount = 0
    for (const span of map.values()) {
      const sec = Math.max(0, (span.last - span.first) / 1000)
      if (sec > 0) {
        sumSec += sec
        multiCount++
      }
    }
    if (multiCount > 0) {
      db.prepare('UPDATE eval_session_summary SET avg_active_sec = ?, updated_at = ? WHERE session_id = ?')
        .run(+(sumSec / multiCount).toFixed(1), now, sessionId)
    }
  }

  function creditActiveWindows(sessionId: string, now: number, delta: {likes?: number; chats?: number; follows?: number}) {
    for (let i = activeWindows.length - 1; i >= 0; i--) {
      const w = activeWindows[i]
      if (now - w.emittedAt > IMPACT_WINDOW_MS) {
        activeWindows.splice(i, 1)
        continue
      }
      if (w.sessionId === sessionId && now >= w.emittedAt) {
        db.prepare(`
          UPDATE eval_speech_impact
          SET likes_20s = likes_20s + ?, chats_20s = chats_20s + ?, follows_20s = follows_20s + ?
          WHERE id = ?
        `).run(delta.likes ?? 0, delta.chats ?? 0, delta.follows ?? 0, w.id)
      }
    }
  }

  function recordRoomLikes(sessionId: string, gameId: string, mode: 'simulator' | 'tikfinity', totalLikeCount: number, now = Date.now()) {
    const safe = Math.max(0, Math.floor(totalLikeCount))
    if (!sessionId || !safe) return
    ensureSession(sessionId, gameId, mode, now)
    db.prepare(`
      UPDATE eval_session_summary
      SET total_likes_room = MAX(total_likes_room, ?), updated_at = ?
      WHERE session_id = ?
    `).run(safe, now, sessionId)
  }

  function recordChat(sessionId: string, gameId: string, mode: 'simulator' | 'tikfinity', userId: string | undefined, outcome: string, now = Date.now()) {
    if (!sessionId) return
    ensureSession(sessionId, gameId, mode, now)
    db.prepare(`
      UPDATE eval_session_summary
      SET total_chats = total_chats + 1,
          accepted_chats = accepted_chats + ?,
          other_chats = other_chats + ?,
          updated_at = ?
      WHERE session_id = ?
    `).run(outcome === 'accepted' ? 1 : 0, outcome === 'other' ? 1 : 0, now, sessionId)
    trackUserSpan(sessionId, userId, now)
    creditActiveWindows(sessionId, now, {chats: 1})
  }

  function recordInteraction(
    sessionId: string,
    gameId: string,
    mode: 'simulator' | 'tikfinity',
    userId: string | undefined,
    kind: 'LIKE' | 'FOLLOW' | 'SHARE' | 'JOIN' | 'GIFT',
    count = 1,
    now = Date.now()
  ) {
    if (!sessionId) return
    const n = Math.max(1, Math.floor(count))
    ensureSession(sessionId, gameId, mode, now)
    if (kind === 'LIKE') {
      db.prepare('UPDATE eval_session_summary SET total_likes_session = total_likes_session + ?, updated_at = ? WHERE session_id = ?').run(n, now, sessionId)
      creditActiveWindows(sessionId, now, {likes: n})
    } else if (kind === 'FOLLOW') {
      db.prepare('UPDATE eval_session_summary SET follows = follows + 1, updated_at = ? WHERE session_id = ?').run(now, sessionId)
      creditActiveWindows(sessionId, now, {follows: 1})
    } else if (kind === 'SHARE') {
      db.prepare('UPDATE eval_session_summary SET shares = shares + 1, updated_at = ? WHERE session_id = ?').run(now, sessionId)
    } else if (kind === 'JOIN') {
      db.prepare('UPDATE eval_session_summary SET joins = joins + 1, updated_at = ? WHERE session_id = ?').run(now, sessionId)
    } else if (kind === 'GIFT') {
      db.prepare('UPDATE eval_session_summary SET gifts = gifts + ?, updated_at = ? WHERE session_id = ?').run(n, now, sessionId)
    }
    trackUserSpan(sessionId, userId, now)
  }

  function recordSpeech(sessionId: string, gameId: string, mode: 'simulator' | 'tikfinity', category: string | undefined, now = Date.now()) {
    if (!sessionId) return
    ensureSession(sessionId, gameId, mode, now)
    db.prepare('UPDATE eval_session_summary SET tts_clips = tts_clips + 1, updated_at = ? WHERE session_id = ?').run(now, sessionId)
    const cat = category?.trim() || 'UNCATEGORIZED'
    const res = db.prepare(`
      INSERT INTO eval_speech_impact (session_id, game_id, category, emitted_at)
      VALUES (?, ?, ?, ?)
    `).run(sessionId, gameId, cat, now)
    activeWindows.push({id: Number(res.lastInsertRowid), sessionId, emittedAt: now})
    if (activeWindows.length > 32) activeWindows.shift()
  }

  function recordAnim(sessionId: string, gameId: string, mode: 'simulator' | 'tikfinity', now = Date.now()) {
    if (!sessionId) return
    ensureSession(sessionId, gameId, mode, now)
    db.prepare('UPDATE eval_session_summary SET anim_events = anim_events + 1, updated_at = ? WHERE session_id = ?').run(now, sessionId)
  }

  function latestSession(gameId: string, mode?: 'simulator' | 'tikfinity'): EvalSessionSummary | null {
    const row = mode
      ? db.prepare('SELECT * FROM eval_session_summary WHERE game_id = ? AND mode = ? ORDER BY updated_at DESC LIMIT 1').get(gameId, mode)
      : db.prepare('SELECT * FROM eval_session_summary WHERE game_id = ? ORDER BY updated_at DESC LIMIT 1').get(gameId)
    if (!row) return null
    return {
      sessionId: String(row.session_id),
      gameId: String(row.game_id),
      mode: row.mode === 'tikfinity' ? 'tikfinity' : 'simulator',
      startedAt: Number(row.started_at),
      updatedAt: Number(row.updated_at),
      totalLikesRoom: Number(row.total_likes_room),
      totalLikesSession: Number(row.total_likes_session),
      totalChats: Number(row.total_chats),
      acceptedChats: Number(row.accepted_chats),
      otherChats: Number(row.other_chats),
      joins: Number(row.joins),
      follows: Number(row.follows),
      shares: Number(row.shares),
      gifts: Number(row.gifts),
      ttsClips: Number(row.tts_clips),
      animEvents: Number(row.anim_events),
      avgActiveSec: Number(row.avg_active_sec)
    }
  }

  function speechImpactByCategory(sessionId: string): SpeechCategoryImpact[] {
    const rows = db.prepare(`
      SELECT category,
             COUNT(*) AS clips,
             ROUND(AVG(likes_20s), 1) AS avg_likes,
             ROUND(AVG(chats_20s), 2) AS avg_chats,
             SUM(follows_20s) AS follows
      FROM eval_speech_impact
      WHERE session_id = ?
      GROUP BY category
      ORDER BY avg_likes DESC, clips DESC
    `).all(sessionId)
    return rows.map(r => ({
      category: String(r.category),
      clips: Number(r.clips),
      avgLikes20s: Number(r.avg_likes),
      avgChats20s: Number(r.avg_chats),
      follows20s: Number(r.follows)
    }))
  }

  return {
    recordRoomLikes,
    recordChat,
    recordInteraction,
    recordSpeech,
    recordAnim,
    latestSession,
    speechImpactByCategory
  }
}
