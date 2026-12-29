import * as T from 'three'

/**
 * Peta Rasio Posisi Tunggal (Single Source of Truth) untuk Kanvas 9:16 Warung Bakso Nusantara:
 * Batas horizontal seluruh elemen HUD mengikuti batas kiri-kanan Buku Menu (left: 6%, right: 94%, width: 88%).
 * - Zona 0 (0.0%  - 9.4%) : UI bawaan TikTok LIVE & Timer LIVE (right: 6%)
 * - Zona 1 (9.4%  - 33.4%): Buku Menu 2-Halaman (.menu-book-wrap, left: 6%, width: 88%)
 * - Zona 2 (34.8% - 40.2%): Slot tunggal Banner (.spotlight / .cook-pill / .chef-bubble, width: 88%)
 * - Zona 3 (43.2% - 50.5%): Hologram User 3D di bawah banner (pusat 46.8%, 0 bentrok dengan Sutradara 360°)
 * - Zona 4 (52.8% - 72.5%): Panggung 3D, Koki, Meja & Label Pelanggan saat hologram aktif
 * - Zona 5 (72.5% - 88.8%): CTA #call (bottom: 24.5%) & Kartu Sultan Bakso rata kiri (left: 6%, bottom: 11.2%)
 * - Zona 6 (89.0% - 100%) : Ruang aman bawah TikTok LIVE
 */
export const SAFE_ZONES = {
  menuLeftPct: 6,
  menuRightPct: 94,
  menuWidthPct: 88,
  headerTopPct: 15.8,
  headerBottomPct: 39.2,
  bannerTopPct: 40.5,
  bannerBottomPct: 45.8,
  hologramMinPct: 48.0,
  hologramCenterPct: 51.0,
  hologramMaxPct: 54.5,
  labelMinIdlePct: 41.0,
  labelMinWithHologramPct: 55.5,
  labelMaxBottomPct: 72.0,
  labelMinLeftPct: 24.0,
  labelMaxLeftPct: 72.0
} as const

/** Peta koordinat 3D & rasio layar seluruh animasi warung (referensi tunggal saat menambah animasi baru). */
export const WARUNG_ANIMATION_ANCHORS = {
  frameHorizontal: {leftPct: 6, rightPct: 94, widthPct: 88},
  droneFrame: {topPct: 34.2, rightPct: 6, bottomPct: 27.8, leftPct: 6},
  sultanBoard: {leftPct: 6, bottomPct: 11.2, widthPct: 44},
  ctaPill: {centerPct: 50, bottomPct: 24.5, maxWidthPct: 88},
  world3D: {
    canopyCenter: [0, 3.86, -1.46] as const,
    chefPos: [0, 0, -2.05] as const,
    roseBouquet: [0.46, 1.82, -1.65] as const,
    coffeeCup: [0.32, 2.1, -1.68] as const,
    fallbackBowl: [0, 2.02, -1.78] as const,
    droneOrbit: [0, 4.1, 1.5] as const,
    moneyGunCrown: [0, 3.35, -0.8] as const,
    moneyCannonsX: 3.35,
    galaxyPlanet: [0, 5.1, -1.2] as const,
    hologramFallback: [0, 7.65, -1.5] as const
  }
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
 * SELALU terproyeksi di bawah papan nama layar (default `top = 42%`, `left = 50%`)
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

  // 50% viewport menjaga tulisan gift di bawah papan nama tanpa menutupnya.
  const worldWidth = frustumWidth * 0.50 * scaleMul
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
  minGapX = 28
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
