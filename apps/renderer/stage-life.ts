import * as T from 'three';
import { actorRig } from './art.ts';
import { projectSafeLabel } from './safe-zone.ts';

export type LampMilestone = {
  litCount: number;
  celebrating: boolean;
  label: string;
};

const BULB_XS = [-2.4, -1.2, 0, 1.2, 2.4] as const;

export function lampMilestone(servedTotal = 0): LampMilestone {
  const total = Math.floor(servedTotal);
  if (total <= 0) {
    return { litCount: 0, celebrating: false, label: '5 porsi lagi: semua lampu nyala' };
  }
  if (total % 5 === 0) {
    return { litCount: 5, celebrating: true, label: 'Semua lampu nyala! ✨' };
  }
  const rem = total % 5;
  return {
    litCount: rem,
    celebrating: false,
    label: `${5 - rem} porsi lagi: semua lampu nyala`,
  };
}

export function buildCatMesh(): {
  group: T.Group;
  tail: T.Group;
  leftEar: T.Mesh;
  rightEar: T.Mesh;
  eyes: T.Mesh;
} {
  const group = new T.Group();
  const orangeMat = new T.MeshLambertMaterial({ color: 0xe8833a });
  const creamMat = new T.MeshLambertMaterial({ color: 0xfff3d1 });
  const darkMat = new T.MeshLambertMaterial({ color: 0x221712 });

  const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.23, 0.46, 10), orangeMat);
  body.position.set(0, 0.25, 0);

  const chest = new T.Mesh(new T.SphereGeometry(0.15, 8, 6), creamMat);
  chest.position.set(0, 0.28, 0.1);

  const pawGeo = new T.SphereGeometry(0.065, 6, 5);
  const pawL = new T.Mesh(pawGeo, creamMat);
  pawL.position.set(-0.09, 0.06, 0.18);
  const pawR = new T.Mesh(pawGeo, creamMat);
  pawR.position.set(0.09, 0.06, 0.18);

  const head = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), orangeMat);
  head.position.set(0, 0.62, 0.14);

  const muzzle = new T.Mesh(new T.SphereGeometry(0.075, 7, 5), creamMat);
  muzzle.position.set(0, 0.57, 0.31);

  const nose = new T.Mesh(new T.SphereGeometry(0.026, 5, 4), darkMat);
  nose.position.set(0, 0.59, 0.37);

  const earGeo = new T.ConeGeometry(0.075, 0.16, 4);
  const leftEar = new T.Mesh(earGeo, orangeMat);
  leftEar.position.set(-0.12, 0.8, 0.14);
  leftEar.rotation.z = 0.22;

  const rightEar = new T.Mesh(earGeo, orangeMat);
  rightEar.position.set(0.12, 0.8, 0.14);
  rightEar.rotation.z = -0.22;

  const eyeGeo = new T.SphereGeometry(0.032, 6, 5);
  const eyes = new T.Mesh(eyeGeo, darkMat);
  eyes.position.set(-0.07, 0.64, 0.32);
  const rightEye = new T.Mesh(eyeGeo, darkMat);
  rightEye.position.set(0.14, 0, 0);
  eyes.add(rightEye);

  const tail = new T.Group();
  tail.position.set(0, 0.24, -0.22);

  const tailBase = new T.Mesh(new T.CylinderGeometry(0.038, 0.046, 0.24, 6), orangeMat);
  tailBase.position.set(0, 0.11, -0.06);
  tailBase.rotation.x = -0.45;

  const tailUpper = new T.Mesh(new T.CylinderGeometry(0.034, 0.038, 0.2, 6), orangeMat);
  tailUpper.position.set(0, 0.29, -0.12);
  tailUpper.rotation.x = -0.1;

  const tailTip = new T.Mesh(new T.SphereGeometry(0.038, 6, 5), creamMat);
  tailTip.position.set(0, 0.4, -0.13);

  tail.add(tailBase, tailUpper, tailTip);
  group.add(body, chest, pawL, pawR, head, muzzle, nose, leftEar, rightEar, eyes, tail);

  return { group, tail, leftEar, rightEar, eyes };
}

function disposeAssets(rootObj: T.Object3D): void {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  rootObj.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) {
          if (m) materials.add(m);
        }
      } else if (obj.material) {
        materials.add(obj.material);
      }
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

function clipName(raw: string, maxLen = 14): string {
  const chars = Array.from(raw.trim());
  return chars.length > maxLen ? chars.slice(0, maxLen).join('') : chars.join('');
}

export function createStageLife(scene: T.Scene, stage?: Pick<HTMLElement, 'append'>) {
  const root = new T.Group();
  scene.add(root);

  const bulbGeo = new T.SphereGeometry(0.16, 8, 6);
  const bulbs: T.Mesh[] = BULB_XS.map((x) => {
    const mat = new T.MeshBasicMaterial({ color: 0x6e3b23 });
    const mesh = new T.Mesh(bulbGeo, mat);
    mesh.position.set(x, 3.34, -1.48);
    mesh.scale.setScalar(0.88);
    root.add(mesh);
    return mesh;
  });

  const helperRig = actorRig(4);
  const helperGroup = new T.Group();
  helperGroup.position.set(4.52, 0, -1.85);
  helperGroup.rotation.y = -1.25;
  helperGroup.visible = false;

  const fan = new T.Mesh(
    new T.BoxGeometry(0.28, 0.24, 0.04),
    new T.MeshLambertMaterial({ color: 0xd99b4e })
  );
  fan.position.set(0, 0.14, 0.08);
  helperRig.rightHand.add(fan);
  helperGroup.add(helperRig.group);
  root.add(helperGroup);

  let helperLabel: HTMLDivElement | null = null;
  if (stage && typeof document !== 'undefined') {
    helperLabel = document.createElement('div');
    helperLabel.className = 'helper-tag';
    helperLabel.hidden = true;
    stage.append(helperLabel);
  }

  const cat = buildCatMesh();
  cat.group.position.set(3.92, 0, 7.25);
  cat.group.rotation.y = -0.35;
  root.add(cat.group);

  let celebrating = false;
  let hasHelper = false;
  const projVec = new T.Vector3();

  function update(opts: {
    servedTotal?: number;
    lampOn?: boolean;
    helper?: { id: string; username: string };
    lowQuality?: boolean;
  }): LampMilestone {
    const m = lampMilestone(opts.servedTotal ?? 0);
    celebrating = m.celebrating;

    for (let i = 0; i < bulbs.length; i++) {
      const bulb = bulbs[i];
      const mat = bulb.material as T.MeshBasicMaterial;
      if (i < m.litCount) {
        mat.color.setHex(m.celebrating ? 0xfff7ae : 0xffe066);
        bulb.scale.setScalar(m.celebrating ? 1.28 : 1.12);
      } else if (opts.lampOn) {
        mat.color.setHex(0xd9822b);
        bulb.scale.setScalar(0.95);
      } else {
        mat.color.setHex(0x6e3b23);
        bulb.scale.setScalar(0.88);
      }
    }

    hasHelper = Boolean(opts.helper);
    helperGroup.visible = hasHelper;
    if (helperLabel) {
      if (opts.helper) {
        const clip = clipName(opts.helper.username || opts.helper.id, 14);
        helperLabel.textContent = `${clip} bantu kipas!`;
        helperLabel.hidden = false;
      } else {
        helperLabel.textContent = '';
        helperLabel.hidden = true;
      }
    }

    return m;
  }

  function step(
    _advance: number,
    time: number,
    opts?: { windy?: boolean; cheering?: boolean; view?: T.Camera; hologramActive?: boolean }
  ): void {
    const t = Math.max(0, time);

    // Warung cat idle animations & celebration bounce
    cat.tail.rotation.z = 0.46 * Math.sin(t * 3.4);
    cat.eyes.scale.y = t % 4.3 < 0.14 ? 0.12 : 1;
    const earPhase = t % 6.5;
    cat.rightEar.rotation.z =
      -0.22 - (earPhase < 0.22 ? 0.26 * Math.sin((earPhase / 0.22) * Math.PI) : 0);
    cat.group.position.y = opts?.cheering ? Math.abs(Math.sin(t * 12)) * 0.28 : 0;

    // Canopy milestone bulbs wind sway & celebration pulse
    for (let i = 0; i < bulbs.length; i++) {
      const bulb = bulbs[i];
      bulb.position.x = opts?.windy ? BULB_XS[i] + 0.045 * Math.sin(t * 2.8 + i) : BULB_XS[i];
      if (celebrating) {
        bulb.scale.setScalar(1.22 + 0.1 * Math.sin(t * 9 + i));
      }
    }

    // Tap-Tap Like fan helper animations & floating label projection
    if (helperGroup.visible) {
      const fanWave = Math.sin(t * 16);
      helperRig.rightHand.position.set(0.34, 0.62 + 0.14 * fanWave, 0.28);
      helperRig.rightHand.rotation.x = 0.65 * fanWave;
      helperRig.group.position.y = Math.abs(Math.sin(t * 8)) * 0.08;
      helperRig.eyes.scale.y = t % 3.7 < 0.14 ? 0.12 : 1;

      if (helperLabel && hasHelper && opts?.view) {
        projVec.set(
          helperGroup.position.x,
          helperGroup.position.y + 2.35,
          helperGroup.position.z
        );
        const safe = projectSafeLabel(projVec, opts.view, {
          hologramActive: Boolean(opts.hologramActive)
        });
        helperLabel.hidden = !safe.visible;
        if (safe.visible) {
          helperLabel.style.left = `${safe.leftPct.toFixed(2)}%`;
          helperLabel.style.top = `${safe.topPct.toFixed(2)}%`;
        }
      }
    }
  }

  function dispose(): void {
    if (helperLabel) {
      helperLabel.remove();
      helperLabel = null;
    }
    scene.remove(root);
    disposeAssets(root);
  }

  return {
    root,
    bulbs,
    helperGroup,
    helperRig,
    helperLabel,
    cat,
    update,
    step,
    dispose,
  };
}
