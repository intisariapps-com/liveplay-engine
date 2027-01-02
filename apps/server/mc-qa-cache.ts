import {randomUUID} from 'node:crypto'
import type {DatabaseSync} from 'node:sqlite'

const STOPWORDS = new Set([
  'bang', 'kak', 'kakak', 'min', 'om', 'bro', 'sis', 'mas', 'mbak', 'gan',
  'dong', 'nih', 'ya', 'yaa', 'yah', 'sih', 'deh', 'kok', 'tuh', 'kah', 'nya',
  'yang', 'yg', 'di', 'ke', 'dari', 'dan', 'atau', 'ini', 'itu', 'ada',
  'mau', 'bisa', 'boleh', 'tolong', 'coba', 'aku', 'saya', 'gue', 'gw', 'lu', 'lo', 'kamu',
  'aja', 'saja', 'lagi', 'banget', 'bgt', 'gak', 'nggak', 'ga', 'enggak'
])

export function tokenizeQuestion(raw: string): string[] {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return []
  const words = cleaned.split(' ').filter(w => w.length >= 2)
  const filtered = words.filter(w => !STOPWORDS.has(w))
  const base = filtered.length >= 2 ? filtered : words
  return Array.from(new Set(base)).sort()
}

export function jaccardSimilarity(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return 0
  const setA = new Set(a)
  let inter = 0
  for (const token of b) {
    if (setA.has(token)) inter++
  }
  const union = setA.size + b.length - inter
  return union > 0 ? inter / union : 0
}

export function sanitizeCachedReply(raw: string): string {
  return raw
    .replace(/@[a-zA-Z0-9_.-]+/g, '')
    .replace(/\s+([,!.?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export type McQaCacheMatch = {
  id: string
  questionClean: string
  replyText: string
  score: number
}

export type McQaCacheStats = {
  entries: number
  totalHits: number
}

export type McQaCacheStore = ReturnType<typeof createMcQaCacheStore>

export function createMcQaCacheStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mc_qa_cache (
      id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      question_norm TEXT NOT NULL,
      tokens_json TEXT NOT NULL,
      question_clean TEXT NOT NULL,
      reply_text TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'balanced',
      hit_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      last_used_at INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_mc_qa_cache_game ON mc_qa_cache(game_id, last_used_at);
  `)

  const insertStmt = db.prepare(`
    INSERT INTO mc_qa_cache (id, game_id, question_norm, tokens_json, question_clean, reply_text, mode, hit_count, created_at, last_used_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 0)
  `)
  const findByNormStmt = db.prepare(`
    SELECT id FROM mc_qa_cache WHERE game_id=? AND question_norm=? LIMIT 1
  `)
  const updateReplyStmt = db.prepare(`
    UPDATE mc_qa_cache SET question_clean=?, reply_text=?, mode=?, tokens_json=? WHERE id=?
  `)
  const listByGameStmt = db.prepare(`
    SELECT id, tokens_json, question_clean, reply_text, last_used_at
    FROM mc_qa_cache
    WHERE game_id=?
    ORDER BY hit_count DESC, created_at DESC
    LIMIT 300
  `)
  const markHitStmt = db.prepare(`
    UPDATE mc_qa_cache SET hit_count = hit_count + 1, last_used_at = ? WHERE id = ?
  `)
  const statsStmt = db.prepare(`
    SELECT COUNT(*) AS entries, COALESCE(SUM(hit_count), 0) AS total_hits
    FROM mc_qa_cache WHERE game_id=?
  `)
  const clearStmt = db.prepare(`DELETE FROM mc_qa_cache WHERE game_id=?`)

  return {
    saveEntry(input: {
      gameId: string
      questionClean: string
      replyText: string
      mode: string
      nowMs?: number
    }): boolean {
      const tokens = tokenizeQuestion(input.questionClean)
      const reply = sanitizeCachedReply(input.replyText)
      if (tokens.length < 2 || reply.length < 10) return false
      const norm = tokens.join(' ')
      const now = input.nowMs ?? Date.now()
      const existing = findByNormStmt.get(input.gameId, norm) as {id?: string} | undefined
      if (existing?.id) {
        updateReplyStmt.run(input.questionClean.trim(), reply, input.mode, JSON.stringify(tokens), existing.id)
      } else {
        insertStmt.run(randomUUID(), input.gameId, norm, JSON.stringify(tokens), input.questionClean.trim(), reply, input.mode, now)
      }
      return true
    },
    findMatch(
      gameId: string,
      rawQuestion: string,
      nowMs = Date.now(),
      cooldownMs = 15 * 60_000,
      minScore = 0.65
    ): McQaCacheMatch | null {
      const queryTokens = tokenizeQuestion(rawQuestion)
      if (queryTokens.length < 2) return null
      const rows = listByGameStmt.all(gameId) as Array<{
        id: string
        tokens_json: string
        question_clean: string
        reply_text: string
        last_used_at: number
      }>
      let best: McQaCacheMatch | null = null
      for (const row of rows) {
        if (row.last_used_at > 0 && nowMs - row.last_used_at < cooldownMs) continue
        let tokens: string[] = []
        try {
          tokens = JSON.parse(row.tokens_json) as string[]
        } catch {
          continue
        }
        const score = jaccardSimilarity(queryTokens, tokens)
        if (score >= minScore && (!best || score > best.score)) {
          best = {
            id: row.id,
            questionClean: row.question_clean,
            replyText: row.reply_text,
            score
          }
        }
      }
      if (best) {
        markHitStmt.run(nowMs, best.id)
      }
      return best
    },
    stats(gameId: string): McQaCacheStats {
      const row = statsStmt.get(gameId) as {entries?: number; total_hits?: number} | undefined
      return {
        entries: Number(row?.entries ?? 0),
        totalHits: Number(row?.total_hits ?? 0)
      }
    },
    clear(gameId: string) {
      clearStmt.run(gameId)
    }
  }
}
