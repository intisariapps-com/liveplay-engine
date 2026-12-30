import type {FastifyInstance} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
import type {CustomDialogue, DialogueStore} from '../../games/warung-bakso/dialogue-store.ts'

export function registerDialogueRoutes(
  app: FastifyInstance,
  deps: {db: DatabaseSync; dialogueStore: DialogueStore; getActiveGameId: () => string}
): void {
  const {db, dialogueStore, getActiveGameId} = deps
  app.post<{Body: {action?: unknown; entry?: unknown; id?: unknown; enabled?: unknown; entries?: unknown}}>(
    '/api/dialogue',
    async (req, reply) => {
      if (getActiveGameId() !== dialogueStore.gameId) return reply.code(409).send({result: 'wrong_game'})
      const body = req.body
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply.code(400).send({result: 'invalid'})
      const list = () => dialogueStore.categories.flatMap(category => dialogueStore.list(category))
      if (body.action === 'list' || body.action === 'export') {
        return {result: 'accepted', entries: list(), count: dialogueStore.count()}
      }
      if (body.action === 'toggle') {
        if (typeof body.id !== 'string' || typeof body.enabled !== 'boolean') return reply.code(400).send({result: 'invalid'})
        return dialogueStore.setEnabled(body.id, body.enabled) ? {result: 'accepted'} : reply.code(404).send({result: 'not_found'})
      }
      const inputs = body.action === 'add'
        ? [body.entry]
        : body.action === 'import' && Array.isArray(body.entries) && body.entries.length <= 30
          ? body.entries
          : null
      if (!inputs || !inputs.length) return reply.code(400).send({result: 'invalid'})
      try {
        db.exec('BEGIN')
        for (const value of inputs) {
          if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid')
          const item = value as Record<string, unknown>
          const custom: CustomDialogue = {
            id: item.id as string,
            category: item.category as CustomDialogue['category'],
            subIntent: item.subIntent as string,
            template: item.template as string,
            weight: item.weight as number,
            ...(item.ctaIntent !== undefined ? {ctaIntent: item.ctaIntent as CustomDialogue['ctaIntent']} : {}),
            ...(typeof item.replyTemplate === 'string' ? {replyTemplate: item.replyTemplate} : {})
          }
          dialogueStore.addCustom(custom)
        }
        db.exec('COMMIT')
        return {result: 'accepted', count: dialogueStore.count()}
      } catch {
        db.exec('ROLLBACK')
        return reply.code(400).send({result: 'invalid'})
      }
    }
  )
}
