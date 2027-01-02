import type {FastifyInstance} from 'fastify'
import type {PortalConfig, PortalSwitchReason} from '../../packages/game-sdk/index.ts'
import {createPortalSwitcher, type PortalSwitchDeps, type PortalSwitcher} from './portal-switch.ts'

export function attachServerPortal(
  app: FastifyInstance,
  deps: PortalSwitchDeps & {isAuthorized: (req: {headers: Record<string, unknown>}) => boolean}
): PortalSwitcher {
  const portal = createPortalSwitcher(deps)
  registerPortalRoutes(app, {portal, isAuthorized: deps.isAuthorized})
  return portal
}

export function registerPortalRoutes(
  app: FastifyInstance,
  deps: {
    portal: PortalSwitcher
    isAuthorized: (req: {headers: Record<string, unknown>}) => boolean
  }
) {
  app.get('/api/portal/status', async (req, reply) => {
    if (!deps.isAuthorized(req)) return reply.code(401).send({result: 'denied'})
    return {result: 'accepted', ...deps.portal.getStatus()}
  })

  app.post<{Body: {targetGameId?: unknown; reason?: unknown; summonedBy?: unknown; giftName?: unknown; coins?: unknown}}>(
    '/api/portal/trigger',
    async (req, reply) => {
      if (!deps.isAuthorized(req)) return reply.code(401).send({result: 'denied'})
      const body = req.body ?? {}
      if (typeof body.targetGameId !== 'string' || !body.targetGameId.trim()) {
        return reply.code(400).send({result: 'invalid', message: 'targetGameId wajib diisi.'})
      }
      const reason: PortalSwitchReason = body.reason === 'gift-direct' || body.reason === 'gift-bar' || body.reason === 'hub-poll'
        ? body.reason
        : 'operator'
      const res = deps.portal.requestSwitch({
        targetGameId: body.targetGameId.trim(),
        reason,
        summonedBy: typeof body.summonedBy === 'string' && body.summonedBy.trim() ? body.summonedBy.trim() : undefined,
        giftName: typeof body.giftName === 'string' && body.giftName.trim() ? body.giftName.trim() : undefined,
        coins: typeof body.coins === 'number' && Number.isFinite(body.coins) ? body.coins : undefined
      })
      if (!res.ok) {
        const status = res.code === 'unknown_game' || res.code === 'same_game' ? 400 : 409
        return reply.code(status).send({result: res.code ?? 'rejected', message: res.message})
      }
      return {result: 'accepted', ...deps.portal.getStatus()}
    }
  )

  app.post('/api/portal/cancel', async (req, reply) => {
    if (!deps.isAuthorized(req)) return reply.code(401).send({result: 'denied'})
    const ok = deps.portal.cancel()
    return {result: ok ? 'accepted' : 'ignored', cancelled: ok, ...deps.portal.getStatus()}
  })

  app.post<{Body: Partial<PortalConfig>}>('/api/portal/config', async (req, reply) => {
    if (!deps.isAuthorized(req)) return reply.code(401).send({result: 'denied'})
    deps.portal.saveConfig(req.body ?? {})
    return {result: 'accepted', ...deps.portal.getStatus()}
  })
}
