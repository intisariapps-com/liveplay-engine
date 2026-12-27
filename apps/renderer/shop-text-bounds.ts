import * as T from 'three'
import {DEFAULT_CAMERA_FOV, DEFAULT_CAMERA_LOOK, DEFAULT_CAMERA_POS} from './camera.ts'

// Tepi luar balok kanopi depan di market() (art.ts): x = ±(5 × .678 + .682 / 2).
const CANOPY_HALF_WIDTH = 3.731
const CANOPY_Y = 3.86
const CANOPY_Z = -1.46

export function shopTextBounds(width: number, height: number) {
  const camera = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, width / height, .1, 120)
  camera.position.set(...DEFAULT_CAMERA_POS)
  camera.lookAt(new T.Vector3(...DEFAULT_CAMERA_LOOK))
  camera.updateMatrixWorld()
  const projectX = (x: number) => (new T.Vector3(x, CANOPY_Y, CANOPY_Z).project(camera).x + 1) * width / 2
  const shopLeft = projectX(-CANOPY_HALF_WIDTH)
  const shopRight = projectX(CANOPY_HALF_WIDTH)
  const shopWidth = shopRight - shopLeft
  const maxWidth = Math.min(shopWidth + 16, width - 24)
  const center = T.MathUtils.clamp((shopLeft + shopRight) / 2, 12 + maxWidth / 2, width - 12 - maxWidth / 2)
  return {shopLeft, shopRight, shopWidth, maxWidth, center, left: center - maxWidth / 2, right: center + maxWidth / 2}
}
