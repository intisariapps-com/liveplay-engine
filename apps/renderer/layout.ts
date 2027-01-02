type Point = [number, number]

/** Pusat 2 meja panjang kiri & kanan (x = ±2.95, z = 4.55). */
export const longTableCenters: Point[] = [[-2.95, 4.55], [2.95, 4.55]]

/**
 * 12 slot makan pada sisi KIRI & KANAN dari 2 meja panjang:
 * - Meja Kiri (x=-2.95): sisi luar (-3.22) & sisi dalam (-2.68) pada z = 2.85, 4.55, 6.25
 * - Meja Kanan (x=+2.95): sisi dalam (+2.68) & sisi luar (+3.22) pada z = 2.85, 4.55, 6.25
 */
export const tables: Point[] = [
  [-3.22, 2.85], [3.22, 2.85],
  [-2.68, 2.85], [2.68, 2.85],
  [-3.22, 4.55], [3.22, 4.55],
  [-2.68, 4.55], [2.68, 4.55],
  [-3.22, 6.25], [3.22, 6.25],
  [-2.68, 6.25], [2.68, 6.25]
]

/** Posisi duduk pelanggan (100% di luar daun meja panjang, jarak ±0.85 dari pusat meja). */
export function projectSeat(seat: number | null): Point {
  const idx = seat ?? 0
  const [mx, mz] = tables[idx] ?? tables[0]
  const centerX = mx < 0 ? longTableCenters[0][0] : longTableCenters[1][0]
  const side = mx < centerX ? -1 : 1
  return [centerX + side * 0.85, mz]
}

/** Orientasi Y (radian) agar pelanggan menghadap ke meja (sedikit serong ke kamera +Z). */
export function seatFacing(seat: number | null): number {
  const idx = seat ?? 0
  const [mx] = tables[idx] ?? tables[0]
  const centerX = mx < 0 ? longTableCenters[0][0] : longTableCenters[1][0]
  return mx < centerX ? 1.12 : -1.12
}

/** Jalur keluar terpisah per sisi & per baris (anti-tumpuk, tidak menabrak antrean masuk). */
export function leaveTarget(seat: number | null): Point {
  const idx = seat ?? 0
  const [sx, sz] = projectSeat(idx)
  const row = Math.floor(idx / 4)
  const inner = Math.abs(sx) < 3.0
  return [Math.sign(sx) * (inner ? 6.9 : 6.7), sz + 0.35 + row * 0.15 + (inner ? 0.24 : 0)]
}

/** Kursi sisi dalam memutar di ujung meja sebelum berjalan ke tepi layar. */
export function leavePath(seat: number | null): Point[] {
  const [sx, sz] = projectSeat(seat)
  const target = leaveTarget(seat)
  if (Math.abs(sx) >= 3.0) return [target]
  return [[sx, sz < 4 ? 1.45 : 7.85], target]
}

/** Pelanggan melewati sisi meja lalu masuk ke depan konter sebelum membayar. */
export function paymentPath(seat: number | null): Point[] {
  const [sx, sz] = projectSeat(seat)
  const outerX = Math.sign(sx || 1) * 4.2
  return [[outerX, sz], [outerX, 1.1], [0, -0.64]]
}

export function position(phase: string, seat: number | null, index: number): Point {
  switch (phase) {
    case 'SPAWN': return [-6.4 - index * 0.9, 0.90 + Math.min(index, 6) * 0.04]
    case 'EATING':
    case 'WALK_TO_SEAT': return projectSeat(seat)
    case 'ORDERING':
    case 'RECEIVING': return [0, -0.64]
    case 'WALK_TO_CHEF':
    case 'PAYING': return [0, -0.64]
    case 'LEAVING':
    case 'DINE_AND_DASH': return leaveTarget(seat)
    default: {
      // Antrean memanjang rapi dari kanan (depan loket) ke kiri (keluar frame kiri, bebas tumpuk)
      return [-0.85 - index * 1.0, 0.72 + Math.min(index, 6) * 0.04]
    }
  }
}

/** Barisan sementara di luar frame Hero layanan; kembali ke jalur normal setelah shot selesai. */
export function serviceQueuePosition(index:number):Point {
  return [-10-index*1.15,.9+Math.min(index,6)*.04]
}

/** Guest/antrean yang menjadi sasaran gift maju ke area tengah selama adegan aktif. */
export function giftPresentationPosition(phase:string,seat:number|null,index:number,center:boolean):Point {return center?[0,1.35]:position(phase,seat,index)}
