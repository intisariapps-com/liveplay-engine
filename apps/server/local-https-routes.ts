import type {FastifyInstance} from 'fastify'
import type {LocalHttpsSetupResult} from './local-https-setup.ts'

type Setup = (() => Promise<LocalHttpsSetupResult>) | undefined

export function createLocalHttpsSetupController({enabled, configured, setup, reason}: {
  enabled: boolean
  configured: boolean
  setup: Setup
  reason?: string
}) {
  let busy = false
  let result: LocalHttpsSetupResult | undefined

  return {
    status() {
      const state = enabled ? 'active' : !configured ? 'disabled' : busy ? 'setup-running' : result?.state ??
        (!setup ? 'unavailable' : reason ? 'failed' : 'not-installed')
      return {
        state,
        transport: enabled ? 'https' : 'http',
        helperAvailable: Boolean(setup),
        ...(result?.message ? {message: result.message} : {}),
        ...(!result?.message && state === 'not-installed' ? {message: 'Sertifikat belum disiapkan untuk akun Windows ini.'} : {}),
        ...(!result?.message && state === 'unavailable' ? {message: 'Helper HTTPS lokal tidak tersedia pada paket ini.'} : {}),
        ...(!result?.message && state === 'failed' && reason ? {message: 'Sertifikat lokal perlu disiapkan ulang.'} : {})
      }
    },
    register(app: FastifyInstance) {
      app.post('/api/local-https/setup', async (_req, reply) => {
        if (enabled) return {result: 'already-active', state: 'active', message: 'HTTPS Lokal sudah aktif.'}
        if (!configured) return reply.code(409).send({result: 'disabled', state: 'disabled', message: 'HTTPS Lokal dinonaktifkan oleh konfigurasi server.'})
        if (busy) return reply.code(409).send({result: 'busy', state: 'setup-running', message: 'Setup HTTPS Lokal sedang berjalan.'})
        if (!setup) {
          result = {ok: false, state: 'unavailable', message: 'Helper HTTPS lokal tidak tersedia pada paket ini.'}
          return reply.code(503).send({result: 'unavailable', ...result})
        }
        busy = true
        try {
          result = await setup()
          return reply.code(result.ok ? 200 : 500).send({result: result.ok ? 'accepted' : 'failed', ...result})
        } catch {
          result = {ok: false, state: 'failed', message: 'Setup HTTPS Lokal gagal. Periksa log aplikasi lalu coba lagi.'}
          return reply.code(500).send({result: 'failed', ...result})
        } finally {
          busy = false
        }
      })
    }
  }
}
