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
  labelMinLeftPct: 6.0,
  labelMaxLeftPct: 94.0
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
  labelWidthPct?: number
  labelHeightPct?: number
  preserveAnchor?: boolean
}

export type SafeLabelProjection = {
  visible: boolean
  leftPct: number
  topPct: number
  clampedTop: boolean
  minTopPct?: number
}

const _proj = new T.Vector3()

/**
 * Memproyeksikan titik 3D ke koordinat persentase layar untuk `.label` / `.helper-tag`:
 * - menyembunyikan otomatis bila objek berada di belakang kamera (`ndc.z > 1` atau `< -1`);
 * - membatasi `leftPct` agar tidak terpotong tepi 9:16;
 * - menyembunyikan label jika jangkar kepala masuk ke Header Poin, Banner, Hologram, atau HUD bawah.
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

  const halfLabelWidth = (options.labelWidthPct ?? 0) / 2
  // Character nameplates must follow the head anchor; never pull an off-screen
  // label into view independently of its owner during spawn/exit animations.
  if (options.preserveAnchor && (rawLeft - halfLabelWidth < 0 || rawLeft + halfLabelWidth > 100)) {
    return {visible: false, leftPct: rawLeft, topPct: rawTop, clampedTop: false}
  }
  const leftPct = options.preserveAnchor
    ? rawLeft
    : T.MathUtils.clamp(rawLeft, SAFE_ZONES.labelMinLeftPct + halfLabelWidth, SAFE_ZONES.labelMaxLeftPct - halfLabelWidth)
  const labelHeightPct = options.labelHeightPct ?? 0
  const baseMinTop = (options.headerSafeBottomPct ?? SAFE_ZONES.labelMinIdlePct) + labelHeightPct
  const inHologramBand = options.hologramActive && leftPct >= 14 && leftPct <= 86
  const minTop = inHologramBand ? Math.max(baseMinTop, SAFE_ZONES.labelMinWithHologramPct + labelHeightPct) : baseMinTop
  if (options.preserveAnchor && (rawTop < minTop || rawTop > SAFE_ZONES.labelMaxBottomPct)) {
    return {visible: false, leftPct, topPct: rawTop, clampedTop: false, minTopPct: minTop}
  }

  const clampedTop = rawTop < minTop || rawTop > SAFE_ZONES.labelMaxBottomPct
  const topPct = T.MathUtils.clamp(rawTop, minTop, SAFE_ZONES.labelMaxBottomPct)
  return {visible: true, leftPct, topPct, clampedTop, minTopPct: minTop}
}

export type LabelPlacement = {
  id: string
  leftPct: number
  topPct: number
  widthPct?: number
  heightPct?: number
  minTopPct?: number
  visible: boolean
}

/**
 * Memisahkan nameplate berdasarkan kotak aktual. Geser hanya sedikit ke atas/dekat
 * jangkar; bila tidak ada ruang, sembunyikan label agar tidak tertukar pemiliknya.
 */
export function resolveLabelStack(
  items: readonly LabelPlacement[],
  maxShiftY = 9,
  maxShiftX = 0
): LabelPlacement[] {
  const placed: LabelPlacement[] = []
  const result = items.map(item => ({...item}))

  for (const curr of result) {
    if (!curr.visible) continue
    const width = curr.widthPct ?? 10
    const height = curr.heightPct ?? 3.4
    const anchorLeft = curr.leftPct
    const anchorTop = curr.topPct
    let found = false
    for (let dy = 0; dy <= maxShiftY && !found; dy += 0.5) {
      for (let dx = 0; dx <= maxShiftX && !found; dx += 1.5) {
        for (const side of dx === 0 ? [0] : [-1, 1]) {
          const left = anchorLeft + dx * side
          const top = anchorTop - dy
          if (left - width / 2 < SAFE_ZONES.labelMinLeftPct || left + width / 2 > SAFE_ZONES.labelMaxLeftPct) continue
          if (top < (curr.minTopPct ?? SAFE_ZONES.labelMinIdlePct + height) || top > SAFE_ZONES.labelMaxBottomPct) continue
          const overlaps = placed.some(prev => {
            const prevWidth = prev.widthPct ?? 10
            const prevHeight = prev.heightPct ?? 3.4
            return Math.abs(prev.leftPct - left) < (prevWidth + width) / 2 &&
              Math.abs((prev.topPct - prevHeight / 2) - (top - height / 2)) < (prevHeight + height) / 2
          })
          if (overlaps) continue
          curr.leftPct = left
          curr.topPct = top
          found = true
          break
        }
      }
    }
    if (found) placed.push(curr)
    else curr.visible = false
  }

  return result
}
