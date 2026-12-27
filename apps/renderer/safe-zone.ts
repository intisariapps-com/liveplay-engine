import * as T from 'three'

/**
 * Peta Zona Vertikal Ketat untuk kanvas vertikal 9:16 (S18):
 * - Zona 0 (0% - 12.2%)   : UI bawaan TikTok LIVE
 * - Zona 1 (12.2% - 21.2%): Header Poin (.hype-hud) / Papan Gift (.gift-board)
 * - Zona 2 (22.0% - 28.0%): Satu slot tunggal Banner (.spotlight / .cook-pill / .chef-bubble)
 * - Zona 3 (29.5% - 39.5%): Zona Emas Hologram User 3D (pusat 34.5%)
 * - Zona 4 (40.0% - 72.5%): Panggung 3D & Label Pelanggan (terklamp aman di bawah HUD)
 * - Zona 5 (73.0% - 89.0%): CTA #call & Kartu Peringkat Sultan Bakso
 * - Zona 6 (89.5% - 100%) : Ruang aman chat TikTok LIVE
 */
export const SAFE_ZONES = {
  headerTopPct: 13.3,
  headerBottomPct: 22.6,
  bannerTopPct: 25.5,
  bannerBottomPct: 30.8,
  hologramMinPct: 31.5,
  hologramCenterPct: 36.2,
  hologramMaxPct: 40.5,
  labelMinIdlePct: 31.8,
  labelMinWithHologramPct: 42.5,
  labelMaxBottomPct: 74.5,
  labelMinLeftPct: 16.0,
  labelMaxLeftPct: 84.0
} as const

export type HologramAnchorOptions = {
  targetTopPct?: number
  distance?: number
  bobPct?: number
  scaleMultiplier?: number
}

export type HologramAnchorResult = {
  position: T.Vector3
  worldWidth: number
  worldHeight: number
}

const _ndc = new T.Vector3()
const _dir = new T.Vector3()

/**
 * Menghitung posisi dunia 3D tepat di depan kamera agar `THREE.Sprite` Hologram
 * SELALU terproyeksi di Zona Emas layar (default `top = 34.5%`, `left = 50%`)
 * dan memiliki ukuran visual konsisten pada semua 13 sudut kamera (Default, Close-Up,
 * Track, Soft Iso, Orbit 360°, maupun Nebula).
 */
export function projectHologramAnchor(
  camera: T.PerspectiveCamera,
  options: HologramAnchorOptions = {}
): HologramAnchorResult {
  const targetTopPct = options.targetTopPct ?? SAFE_ZONES.hologramCenterPct
  const distance = options.distance ?? 14
  const bobPct = options.bobPct ?? 0
  const scaleMul = options.scaleMultiplier ?? 1

  const clampedTop = T.MathUtils.clamp(
    targetTopPct + bobPct,
    SAFE_ZONES.hologramMinPct + 0.5,
    SAFE_ZONES.hologramMaxPct - 0.5
  )
  const ndcY = 1 - clampedTop / 50

  camera.updateMatrixWorld()
  _ndc.set(0, ndcY, 0.5).unproject(camera)
  _dir.copy(_ndc).sub(camera.position).normalize()
  const position = camera.position.clone().addScaledVector(_dir, distance)

  // Hitung tinggi & lebar bidang frustum pada jarak `distance` agar proporsi layar selalu identik
  const vFovRad = T.MathUtils.degToRad(camera.fov)
  const frustumHeight = 2 * distance * Math.tan(vFovRad / 2)
  const frustumWidth = frustumHeight * (camera.aspect || 9 / 16)

  // Hologram menempati ~68% lebar layar & rasio 512:148 (sekitar ~11% tinggi layar)
  const worldWidth = frustumWidth * 0.68 * scaleMul
  const worldHeight = worldWidth * (148 / 512)

  return {position, worldWidth, worldHeight}
}

export type SafeLabelOptions = {
  hologramActive: boolean
  headerSafeBottomPct?: number
}

export type SafeLabelProjection = {
  visible: boolean
  leftPct: number
  topPct: number
  clampedTop: boolean
}

const _proj = new T.Vector3()

/**
 * Memproyeksikan titik 3D ke koordinat persentase layar untuk `.label` / `.helper-tag`:
 * - menyembunyikan otomatis bila objek berada di belakang kamera (`ndc.z > 1` atau `< -1`);
 * - membatasi `leftPct` agar tidak terpotong tepi 9:16;
 * - meng-clamp `topPct` agar TIDAK PERNAH naik menutupi Header Poin, Banner, atau Hologram aktif.
 */
export function projectSafeLabel(
  worldPos: T.Vector3,
  camera: T.Camera,
  options: SafeLabelOptions
): SafeLabelProjection {
  _proj.copy(worldPos).project(camera)
  if (!Number.isFinite(_proj.x) || !Number.isFinite(_proj.y) || _proj.z < -1 || _proj.z > 1) {
    return {visible: false, leftPct: 50, topPct: 50, clampedTop: false}
  }
  const rawLeft = (_proj.x + 1) * 50
  const rawTop = (1 - _proj.y) * 50
  // Sembunyikan bila jauh di luar frustum horizontal (mis. saat kamera orbit menjauh)
  if (rawLeft < -14 || rawLeft > 114 || rawTop < -15 || rawTop > 105) {
    return {visible: false, leftPct: 50, topPct: 50, clampedTop: false}
  }

  const leftPct = T.MathUtils.clamp(rawLeft, SAFE_ZONES.labelMinLeftPct, SAFE_ZONES.labelMaxLeftPct)
  const baseMinTop = options.headerSafeBottomPct ?? SAFE_ZONES.labelMinIdlePct
  const inHologramBand = options.hologramActive && leftPct >= 14 && leftPct <= 86
  const minTop = inHologramBand ? Math.max(baseMinTop, SAFE_ZONES.labelMinWithHologramPct) : baseMinTop
  const clampedTop = rawTop < minTop
  const topPct = T.MathUtils.clamp(rawTop, minTop, SAFE_ZONES.labelMaxBottomPct)

  return {visible: true, leftPct, topPct, clampedTop}
}

export type LabelPlacement = {
  id: string
  leftPct: number
  topPct: number
  visible: boolean
}

/**
 * Memisahkan secara ringan label pelanggan yang jatuh pada koordinat layar hampir identik
 * agar nama penonton tidak saling tumpang tindih saat ramai atau saat `antigrav`.
 */
export function resolveLabelStack(
  items: readonly LabelPlacement[],
  minGapY = 3.4,
  minGapX = 18
): LabelPlacement[] {
  const placed: LabelPlacement[] = []
  const result = items.map(item => ({...item}))

  for (const curr of result) {
    if (!curr.visible) continue
    let guard = 0
    while (guard < 4) {
      const clash = placed.find(
        prev =>
          Math.abs(prev.leftPct - curr.leftPct) < minGapX &&
          Math.abs(prev.topPct - curr.topPct) < minGapY
      )
      if (!clash) break
      curr.topPct = Math.min(SAFE_ZONES.labelMaxBottomPct, clash.topPct + minGapY)
      guard++
    }
    placed.push(curr)
  }

  return result
}
