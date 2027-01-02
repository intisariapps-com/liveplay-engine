import * as T from 'three'

/** A tintable knit pattern reused by the climber and village character shirts. */
export function createCharacterCloth() {
  const size = 64
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rib = x % 4 === 0 ? 12 : 0
      const stitch = (x + y * 2) % 8 < 2 ? 7 : 0
      const stripe = y % 16 < 3 ? 30 : 0
      const shade = 251 - rib - stitch - stripe
      pixels.set([shade, shade, shade, 255], (y * size + x) * 4)
    }
  }
  const texture = new T.DataTexture(pixels, size, size)
  texture.name = 'panjat-kain-rajut'
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
