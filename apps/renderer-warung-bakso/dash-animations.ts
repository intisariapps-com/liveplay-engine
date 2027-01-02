import type * as T from 'three'
import type {DashAnimKey} from '../../games/warung-bakso/payment-policy.ts'

export type DashRigRefs = {
  group: T.Group
  body: T.Object3D
  rightHand: T.Object3D
  leftHand: T.Object3D
  feet: T.Object3D[]
}

/**
 * 6 Animasi 3D Komedi Modul 8 Warung Bakso (`apps/renderer-warung-bakso/dash-animations.ts`):
 * 1. `CHEF_LADLE_CHASE` — Lari zig-zag panik dikejar centong koki.
 * 2. `SLIP_FALL` — Terpeleset kuah + miring kocak.
 * 3. `DISHWASH_PENALTY` — Menggosok mangkuk cepat di samping gerobak.
 * 4. `SNEAK_SPOTLIGHT` — Jalan jinjit pelan ketahuan lampu sorot merah.
 * 5. `LEFT_SHOE_DASH` — Kabur ngebut terpincang sebelah seperti sandal tertinggal.
 * 6. `PET_CHASE` — Melompat-lompat cepat dikejar kucing/satpam warung.
 * Ditambah animasi hormat `PAYING` (2 dtk lempar uang & angguk sopan).
 */
export function applyPaymentOrDashPose(
  rig: DashRigRefs,
  phase: string,
  dashAnim: DashAnimKey | undefined,
  time: number,
  seed: number
): boolean {
  if (phase === 'PAYING') {
    const bow = Math.sin(time * 7 + seed) * 0.16 + 0.12
    rig.body.rotation.x = bow
    rig.body.rotation.z = 0
    rig.rightHand.position.set(0.34, 0.72 + Math.abs(Math.sin(time * 9)) * 0.18, 0.34)
    rig.leftHand.position.set(-0.34, 0.52, 0.18)
    return true
  }
  if (phase !== 'DINE_AND_DASH') return false

  const t = time * 14 + seed
  switch (dashAnim ?? 'CHEF_LADLE_CHASE') {
    case 'CHEF_LADLE_CHASE':
      rig.group.position.x += Math.sin(time * 16 + seed) * 0.025
      rig.body.rotation.x = 0.28
      rig.body.rotation.z = Math.sin(t) * 0.22
      rig.rightHand.position.set(0.38, 0.78 + Math.sin(t) * 0.15, 0.14)
      rig.leftHand.position.set(-0.38, 0.78 - Math.sin(t) * 0.15, 0.14)
      rig.feet.forEach((f, i) => f.position.set(i ? 0.164 : -0.164, 0.24, 0.03 + (i ? 1 : -1) * Math.sin(t) * 0.28))
      return true
    case 'SLIP_FALL':
      rig.body.rotation.x = -0.52 + Math.sin(time * 10 + seed) * 0.12
      rig.body.rotation.z = Math.sin(time * 8 + seed) * 0.38
      rig.rightHand.position.set(0.42, 0.88, -0.05)
      rig.leftHand.position.set(-0.42, 0.88, -0.05)
      return true
    case 'DISHWASH_PENALTY':
      rig.body.rotation.x = 0.26
      rig.body.rotation.z = Math.sin(time * 8 + seed) * 0.07
      rig.rightHand.position.set(0.22 + Math.sin(time * 22) * 0.12, 0.56, 0.34)
      rig.leftHand.position.set(-0.22 - Math.sin(time * 22) * 0.12, 0.56, 0.34)
      return true
    case 'SNEAK_SPOTLIGHT': {
      const tip = Math.sin(time * 6 + seed)
      rig.body.rotation.x = 0.36
      rig.body.rotation.z = tip * 0.16
      rig.rightHand.position.set(0.32, 0.52, 0.24 + tip * 0.08)
      rig.leftHand.position.set(-0.32, 0.52, 0.24 - tip * 0.08)
      return true
    }
    case 'LEFT_SHOE_DASH':
      rig.body.rotation.x = 0.34
      rig.body.rotation.z = 0.2 + Math.sin(t) * 0.15
      rig.rightHand.position.set(0.36, 0.68 + Math.sin(t) * 0.14, 0.18)
      rig.leftHand.position.set(-0.36, 0.68 - Math.sin(t) * 0.14, 0.18)
      return true
    case 'PET_CHASE':
      rig.body.position.y += Math.abs(Math.sin(time * 15 + seed)) * 0.38
      rig.body.rotation.x = 0.24
      rig.body.rotation.z = Math.sin(t) * 0.18
      rig.rightHand.position.set(0.38, 0.84, 0.12)
      rig.leftHand.position.set(-0.38, 0.84, 0.12)
      return true
  }
}

export function formatReputationBadgeLabel(badge?: 'TELADAN' | 'NETRAL' | 'BURONAN'): string {
  if (badge === 'TELADAN') return '⭐ Teladan'
  if (badge === 'BURONAN') return '🚨 BURONAN'
  return ''
}
