import * as T from 'three'

/** Tekstur kayu prosedural deterministik; tanpa unduhan atau gambar referensi. */
export function createWoodMaterial(color: number) {
  const size = 128
  const bytes = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(y * 1.2 + Math.sin(x * .06) * 1.5)
      const fine = Math.sin(y * 6.3 + x * .13)
      const value = Math.round(220 + grain * 18 + fine * 5)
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
  return new T.MeshStandardMaterial({color, map, bumpMap: map, bumpScale: .009, roughness: .53})
}
