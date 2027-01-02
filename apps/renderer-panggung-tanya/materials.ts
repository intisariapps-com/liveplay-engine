import * as T from 'three'

/** Membuat tekstur serat kayu jati prosedural deterministik (1 tekstur dapat dipakai ulang per panggung). */
export function createWoodTexture() {
  const size = 128
  const bytes = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(y * 1.2 + Math.sin(x * .06) * 1.5)
      const fine = Math.sin(y * 6.3 + x * .13)
      const value = Math.round(216 + grain * 20 + fine * 6)
      const at = (y * size + x) * 4
      bytes[at] = value; bytes[at + 1] = value; bytes[at + 2] = value; bytes[at + 3] = 255
    }
  }
  const map = new T.DataTexture(bytes, size, size, T.RGBAFormat)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/** Tekstur kayu prosedural deterministik; tanpa unduhan atau gambar referensi. */
export function createWoodMaterial(color: number, sharedMap?: T.DataTexture) {
  const map = sharedMap ?? createWoodTexture()
  return new T.MeshStandardMaterial({color, map, bumpMap: map, bumpScale: .01, roughness: .54})
}

/** Tekstur motif Batik Kawung Nusantara prosedural deterministik (aman di Node & Browser). */
export function createBatikMaterial(baseHex = 0x1e324a, motifHex = 0xe5a94c, dotHex = 0x1fb8ad) {
  const size = 128
  const bytes = new Uint8Array(size * size * 4)
  const base = new T.Color(baseHex)
  const motif = new T.Color(motifHex)
  const dot = new T.Color(dotHex)
  const c = new T.Color()

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Kisi berulang 32x32 untuk empat kelopak Kawung simetris + titik tengah.
      const u = ((x % 32) / 32) * 2 - 1
      const v = ((y % 32) / 32) * 2 - 1
      const d1 = Math.hypot((u - 0.45) * 1.15, (v - 0.45) * 1.15)
      const d2 = Math.hypot((u + 0.45) * 1.15, (v - 0.45) * 1.15)
      const d3 = Math.hypot((u - 0.45) * 1.15, (v + 0.45) * 1.15)
      const d4 = Math.hypot((u + 0.45) * 1.15, (v + 0.45) * 1.15)
      const centerDist = Math.hypot(u, v)
      const minPetal = Math.min(d1, d2, d3, d4)

      c.copy(base)
      if (minPetal < 0.46 && minPetal > 0.34) {
        c.copy(motif)
      } else if (minPetal <= 0.34 && minPetal > 0.14) {
        c.lerp(motif, 0.28)
      } else if (minPetal <= 0.14) {
        c.copy(dot)
      }
      if (centerDist < 0.14) {
        c.copy(motif)
      }
      const at = (y * size + x) * 4
      bytes[at] = Math.round(c.r * 255)
      bytes[at + 1] = Math.round(c.g * 255)
      bytes[at + 2] = Math.round(c.b * 255)
      bytes[at + 3] = 255
    }
  }
  const map = new T.DataTexture(bytes, size, size, T.RGBAFormat)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1.8, 1.8)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new T.MeshStandardMaterial({color: 0xffffff, map, roughness: 0.62, metalness: 0.05})
}

/** Tekstur siluet peta Nusantara bergaya ilustrasi papan kelas (100% prosedural). */
export function createIndonesiaMapTexture() {
  const w = 256, h = 112
  const bytes = new Uint8Array(w * h * 4)
  const bg = [26, 48, 62]
  const grid = [34, 62, 78]
  const land = [235, 179, 86]
  const highlight = [248, 212, 134]

  // Gugus elips terarah membentuk siluet utama Nusantara (Sumatra, Jawa, Kalimantan, Sulawesi, Bali-NTT, Maluku, Papua).
  const islands: ReadonlyArray<[number, number, number, number, number]> = [
    // [cx, cy, rx, ry, rotRad]
    [42, 46, 26, 9, 0.58],    // Sumatra utara-tengah
    [62, 68, 16, 7, 0.55],    // Sumatra selatan
    [94, 83, 24, 5.2, 0.08],  // Jawa
    [125, 86, 8, 3.6, 0.05],  // Bali - Lombok
    [144, 87, 13, 3.4, 0.02], // Sumbawa - Flores - Timor
    [116, 48, 20, 18, -0.15], // Kalimantan
    [149, 53, 8, 16, 0.2],    // Sulawesi batang
    [156, 41, 12, 4, -0.2],   // Sulawesi utara
    [157, 63, 7, 8, -0.4],    // Sulawesi tenggara
    [176, 56, 6, 9, 0.1],     // Maluku / Halmahera
    [214, 60, 26, 12, 0.22],  // Papua
    [194, 54, 10, 7, -0.2]    // Kepala Burung Papua
  ]

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let col = (x % 24 === 0 || y % 24 === 0) ? grid : bg
      for (const [cx, cy, rx, ry, rot] of islands) {
        const dx = x - cx
        const dy = y - cy
        const cos = Math.cos(-rot)
        const sin = Math.sin(-rot)
        const lx = (dx * cos - dy * sin) / rx
        const ly = (dx * sin + dy * cos) / ry
        const dist = lx * lx + ly * ly
        if (dist <= 1) {
          col = dist < 0.45 ? highlight : land
          break
        }
      }
      const at = ((h - 1 - y) * w + x) * 4
      bytes[at] = col[0]; bytes[at + 1] = col[1]; bytes[at + 2] = col[2]; bytes[at + 3] = 255
    }
  }
  const map = new T.DataTexture(bytes, w, h, T.RGBAFormat)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
