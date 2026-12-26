import type {LiveSessionConfig, PanjatPhaseSpec} from './preset.ts'

export type PacingResolution = {
  spec: PanjatPhaseSpec
  wave: number
  elapsedSec: number
  totalSec: number
}

/**
 * Menghitung Fase Makro aktif & Wave Loop untuk sesi Live Panjat Pinang V2 (GDD §6.1):
 * - 15% terakhir dari total durasi selalu masuk Fase 4 (`final_push`).
 * - Untuk live >= 90 menit (`waveLoopEnabled`), 85% awal berputar dalam blok `waveDurationMinutes`
 *   melewati Fase 1 (warmup) -> Fase 2 (rivalry) -> Fase 3 (chaos).
 */
export function resolvePacingPhase(config: LiveSessionConfig, elapsedSecInput: number): PacingResolution {
  const totalSec = Math.max(60, config.totalDurationMinutes * 60)
  const elapsedSec = Math.max(0, Math.floor(elapsedSecInput))
  const [warmup, rivalry, chaos, finalPush] = config.phases

  const progress = elapsedSec / totalSec
  if (progress >= 0.85) {
    const wave = config.waveLoopEnabled
      ? Math.max(1, Math.floor(elapsedSec / (config.waveDurationMinutes * 60)) + 1)
      : 1
    return {spec: finalPush, wave, elapsedSec, totalSec}
  }

  if (config.waveLoopEnabled) {
    const waveSec = Math.max(60, config.waveDurationMinutes * 60)
    const wave = Math.floor(elapsedSec / waveSec) + 1
    const localFrac = (elapsedSec % waveSec) / waveSec
    // Proporsi relatif Fase 1:2:3 = 15 : 35 : 35 (total 85) -> 17.6% / 58.8% / 100%
    const spec = localFrac < 15 / 85 ? warmup : localFrac < 50 / 85 ? rivalry : chaos
    return {spec, wave, elapsedSec, totalSec}
  }

  const spec = progress < 0.15 ? warmup : progress < 0.5 ? rivalry : chaos
  return {spec, wave: 1, elapsedSec, totalSec}
}
