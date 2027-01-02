import type {FastifyInstance} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
import type {CustomDialogue, DialogueStore} from '../../games/warung-bakso/dialogue-store.ts'
import type {PanjatDialogueStore} from '../../games/panjat-pinang/dialogue-store.ts'
import type {OtherChatKeywordRow} from '../../games/warung-bakso/other-chat-keywords.ts'

export type DialogueRouteStore = {
  gameId: string
  categories: readonly string[]
  speakerMap: Record<'chef' | 'customer', string>
  listAll: () => unknown[]
  count: () => number
  setEnabled: (id: string, enabled: boolean) => boolean
  addCustom: (item: Record<string, unknown>, opts?: {allowBanned?: boolean}) => void
  clearAll?: () => number
  disableSeeds?: (categories?: readonly string[]) => number
  keywords?: {
    list: () => OtherChatKeywordRow[]
    add: (rule:unknown) => OtherChatKeywordRow
    setEnabled: (id:number,enabled:boolean) => boolean
    remove: (id:number) => boolean
  }
}

function extractPlaceholders(entries: readonly unknown[]): string[] {
  const found = new Set<string>()
  for (const row of entries) {
    if (!row || typeof row !== 'object') continue
    const rec = row as {template?: unknown; replyTemplate?: unknown}
    for (const txt of [rec.template, rec.replyTemplate]) {
      if (typeof txt !== 'string') continue
      for (const m of txt.matchAll(/\{[a-zA-Z0-9_]+\}/g)) found.add(m[0])
    }
  }
  return [...found].sort()
}

function extractTones(entries: readonly unknown[]): string[] {
  const found = new Set<string>()
  for (const row of entries) {
    if (!row || typeof row !== 'object') continue
    const rec = row as {tone?: unknown; enabled?: unknown}
    if (rec.enabled === false) continue
    if (typeof rec.tone === 'string' && rec.tone.trim()) found.add(rec.tone.trim())
  }
  return [...found].sort()
}

export function adaptWarungDialogueStore(store: DialogueStore): DialogueRouteStore {
  return {
    gameId: store.gameId,
    categories: store.categories,
    speakerMap: {chef: 'Koki Warung', customer: 'Gadis / Tamu'},
    listAll: () => store.categories.flatMap(category => store.list(category)),
    count: () => store.count(),
    setEnabled: (id, enabled) => store.setEnabled(id, enabled),
    addCustom: (item, opts) => {
      const custom: CustomDialogue = {
        id: item.id as string,
        category: item.category as CustomDialogue['category'],
        subIntent: (typeof item.subIntent === 'string' && item.subIntent.trim() ? item.subIntent : 'custom'),
        ...(typeof item.speaker === 'string' ? {speaker: item.speaker} : {}),
        ...(typeof item.tone === 'string' ? {tone: item.tone} : {}),
        template: item.template as string,
        weight: Number(item.weight ?? 10),
        ...(item.ctaIntent !== undefined ? {ctaIntent: item.ctaIntent as CustomDialogue['ctaIntent']} : {}),
        ...(typeof item.replyTemplate === 'string' ? {replyTemplate: item.replyTemplate} : {})
      }
      store.addCustom(custom, opts)
    },
    clearAll: () => store.clearAll(),
    disableSeeds: categories => store.disableSeeds(categories ?? []),
    keywords: {
      list: store.listOtherChatKeywords,
      add: store.addOtherChatKeyword,
      setEnabled: store.setOtherChatKeywordEnabled,
      remove: store.deleteOtherChatKeyword
    }
  }
}

export function adaptPanjatDialogueStore(store: PanjatDialogueStore): DialogueRouteStore {
  return {
    gameId: store.gameId,
    categories: store.categories,
    speakerMap: {chef: 'MC 17-an', customer: 'Warga Desa'},
    listAll: () => store.listAll(),
    count: () => store.count(),
    setEnabled: (id, enabled) => store.setEnabled(id, enabled),
    addCustom: (item, opts) => {
      store.addCustom({
        id: item.id as string,
        category: item.category as string,
        subIntent: typeof item.subIntent === 'string' ? item.subIntent : 'custom',
        speaker: typeof item.speaker === 'string' ? item.speaker : undefined,
        tone: typeof item.tone === 'string' ? item.tone : undefined,
        template: item.template as string,
        replyTemplate: typeof item.replyTemplate === 'string' ? item.replyTemplate : undefined,
        weight: Number(item.weight ?? 10)
      }, opts)
    },
    disableSeeds: categories => store.disableSeeds(categories ?? [])
  }
}

export function registerDialogueRoutes(
  app: FastifyInstance,
  deps: {db: DatabaseSync; stores: Record<string, DialogueRouteStore>; getActiveGameId: () => string}
): void {
  const {db, stores, getActiveGameId} = deps
  app.post<{Body: {action?: unknown; gameId?: unknown; packGameId?: unknown; entry?: unknown; rule?: unknown; id?: unknown; enabled?: unknown; entries?: unknown; allowBanned?: unknown; replaceSeed?: unknown}}>(
    '/api/dialogue',
    {bodyLimit: 512 * 1024},
    async (req, reply) => {
      const body = req.body
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply.code(400).send({result: 'invalid'})
      const targetGameId = typeof body.gameId === 'string' && body.gameId.trim() ? body.gameId.trim() : getActiveGameId()
      const store = stores[targetGameId]
      if (!store) return reply.code(409).send({result: 'wrong_game'})

      if (typeof body.action==='string' && body.action.startsWith('keyword-')) {
        if(!store.keywords) return reply.code(400).send({result:'not_supported'})
        if(body.action==='keyword-list') return {result:'accepted',gameId:store.gameId,rules:store.keywords.list()}
        if(body.action==='keyword-add') {
          try{return {result:'accepted',gameId:store.gameId,rule:store.keywords.add(body.rule)}}
          catch(err){return reply.code(400).send({result:'invalid',detail:err instanceof Error?err.message:'invalid'})}
        }
        if(!Number.isSafeInteger(body.id) || (body.id as number)<1) return reply.code(400).send({result:'invalid'})
        if(body.action==='keyword-toggle'){
          if(typeof body.enabled!=='boolean') return reply.code(400).send({result:'invalid'})
          return store.keywords.setEnabled(body.id as number,body.enabled)?{result:'accepted'}:reply.code(404).send({result:'not_found'})
        }
        if(body.action==='keyword-delete') return store.keywords.remove(body.id as number)?{result:'accepted'}:reply.code(404).send({result:'not_found'})
        return reply.code(400).send({result:'invalid'})
      }

      if (body.action === 'list' || body.action === 'export') {
        const entries = store.listAll()
        return {
          result: 'accepted',
          schemaVersion: 1,
          gameId: store.gameId,
          speakerMap: store.speakerMap,
          categories: store.categories,
          placeholders: extractPlaceholders(entries),
          tones: extractTones(entries),
          entries,
          count: store.count()
        }
      }
      if (body.action === 'toggle') {
        if (typeof body.id !== 'string' || typeof body.enabled !== 'boolean') return reply.code(400).send({result: 'invalid'})
        return store.setEnabled(body.id, body.enabled) ? {result: 'accepted'} : reply.code(404).send({result: 'not_found'})
      }
      if (body.action === 'clear') {
        if (!store.clearAll) return reply.code(400).send({result: 'not_supported'})
        const deleted = store.clearAll()
        return {result: 'accepted', gameId: store.gameId, deleted, count: store.count()}
      }
      if (body.action === 'import' && typeof body.packGameId === 'string' && body.packGameId.trim() && body.packGameId.trim() !== store.gameId) {
        return reply.code(400).send({result: 'wrong_game_pack'})
      }
      const allowBanned = body.allowBanned === true
      const replaceSeed = body.replaceSeed === true
      const inputs = body.action === 'add'
        ? [body.entry]
        : body.action === 'import' && Array.isArray(body.entries) && body.entries.length <= 500
          ? body.entries
          : null
      if (!inputs || !inputs.length) return reply.code(400).send({result: 'invalid'})

      if (body.action === 'add') {
        try {
          const value = inputs[0]
          if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Data entri tidak valid')
          store.addCustom(value as Record<string, unknown>, {allowBanned})
          return {result: 'accepted', gameId: store.gameId, count: store.count()}
        } catch (err) {
          const detail = err instanceof Error ? err.message : 'invalid'
          return reply.code(400).send({result: 'invalid', detail})
        }
      }

      // Impor batch sebagian: entri yang lolos disimpan, entri yang ditolak dikembalikan beserta alasannya.
      const rejected: Array<{id: string; reason: string}> = []
      const importedCategories = new Set<string>()
      let added = 0
      db.exec('BEGIN')
      try {
        for (const value of inputs) {
          if (!value || typeof value !== 'object' || Array.isArray(value)) {
            rejected.push({id: '(unknown)', reason: 'Bukan objek entri JSON yang valid'})
            continue
          }
          const rec = value as Record<string, unknown>
          const entryId = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : '(tanpa-id)'
          try {
            store.addCustom(rec, {allowBanned})
            if (typeof rec.category === 'string' && rec.category.trim()) importedCategories.add(rec.category.trim())
            added++
          } catch (err) {
            rejected.push({id: entryId, reason: err instanceof Error ? err.message : 'invalid'})
          }
        }
        if (added === 0) {
          db.exec('ROLLBACK')
          return reply.code(400).send({
            result: 'invalid',
            detail: rejected[0] ? `${rejected[0].id}: ${rejected[0].reason}` : 'Semua entri ditolak',
            added: 0,
            rejected
          })
        }
        const disabledSeeds = replaceSeed ? (store.disableSeeds?.([...importedCategories]) ?? 0) : 0
        db.exec('COMMIT')
        return {result: 'accepted', gameId: store.gameId, added, disabledSeeds, rejected, count: store.count()}
      } catch (err) {
        db.exec('ROLLBACK')
        const detail = err instanceof Error ? err.message : 'invalid'
        return reply.code(400).send({result: 'invalid', detail})
      }
    }
  )
}
