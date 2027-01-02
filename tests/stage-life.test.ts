import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildCatMesh, createStageLife, lampMilestone } from '../apps/renderer-warung-bakso/stage-life.ts';

test('lampMilestone calculates 5-serving canopy bulb progression and celebration', () => {
  assert.deepEqual(lampMilestone(), {
    litCount: 0,
    celebrating: false,
    label: '5 porsi lagi: semua lampu nyala',
  });
  assert.deepEqual(lampMilestone(-2), {
    litCount: 0,
    celebrating: false,
    label: '5 porsi lagi: semua lampu nyala',
  });
  const expectedCounts = [0, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
  for (let n = 0; n <= 10; n++) {
    const m = lampMilestone(n);
    assert.equal(m.litCount, expectedCounts[n], `litCount for ${n}`);
    assert.equal(m.celebrating, n > 0 && n % 5 === 0, `celebrating for ${n}`);
  }
  assert.equal(lampMilestone(0).label, '5 porsi lagi: semua lampu nyala');
  assert.equal(lampMilestone(3).label, '2 porsi lagi: semua lampu nyala');
  assert.equal(lampMilestone(5).label, 'Semua lampu nyala! ✨');
  assert.equal(lampMilestone(6).label, '4 porsi lagi: semua lampu nyala');
  assert.equal(lampMilestone(10).label, 'Semua lampu nyala! ✨');
});

test('buildCatMesh builds low-poly orange-cream cat with articulated tail, ears, and eyes', () => {
  const cat = buildCatMesh();
  assert.ok(cat.group instanceof T.Group);
  assert.ok(cat.tail instanceof T.Group);
  assert.ok(cat.leftEar instanceof T.Mesh);
  assert.ok(cat.rightEar instanceof T.Mesh);
  assert.ok(cat.eyes instanceof T.Mesh);
  assert.ok(cat.tail.position.z < 0, 'tail pivot sits at rear of cat');
  assert.ok(cat.eyes.position.z > 0.2, 'eyes sit on front face');
  assert.ok(cat.rightEar.position.y > 0.7, 'ears sit atop head');
});

test('createStageLife manages canopy bulbs, Tap-Tap Like fan helper, and warung cat safely outside corridors', () => {
  const scene = new T.Scene();
  const appended: Array<{
    className: string;
    hidden: boolean;
    textContent: string;
    style: Record<string, string>;
    removed?: boolean;
    remove: () => void;
  }> = [];

  const prevDoc = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).document = {
    createElement(tag: string) {
      assert.equal(tag, 'div');
      const el = {
        className: '',
        hidden: false,
        textContent: '',
        style: {} as Record<string, string>,
        removed: false,
        remove() {
          this.removed = true;
        },
      };
      return el;
    },
  };

  try {
    const stage = {
      append(...nodes: unknown[]) {
        for (const n of nodes) appended.push(n as (typeof appended)[number]);
      },
    } as unknown as Pick<HTMLElement, 'append'>;

    const life = createStageLife(scene, stage);

    assert.equal(scene.children.includes(life.root), true);
    assert.equal(life.bulbs.length, 5);
    assert.deepEqual(
      life.bulbs.map((b) => b.position.x),
      [-2.4, -1.2, 0, 1.2, 2.4]
    );
    for (const b of life.bulbs) {
      assert.equal(b.position.y, 3.34);
      assert.equal(b.position.z, -1.48);
    }

    // Helper & cat placement clear of chef corridor (3.85) and customer queue/tables
    assert.equal(life.helperGroup.visible, false);
    assert.ok(life.helperGroup.position.x > 4.2);
    assert.ok(life.cat.group.position.x > 3.5);
    assert.ok(life.cat.group.position.z > 7.0);
    assert.equal(appended.length, 1);
    assert.equal(appended[0].className, 'helper-tag');
    assert.equal(appended[0].hidden, true);

    // 0 served, lampOn false -> all dim
    life.update({ servedTotal: 0, lampOn: false });
    for (const b of life.bulbs) {
      assert.equal((b.material as T.MeshBasicMaterial).color.getHex(), 0x6e3b23);
      assert.ok(Math.abs(b.scale.x - 0.88) < 1e-6);
    }

    // 3 served, lampOn true -> 3 lit gold, 2 warm evening orange
    const m3 = life.update({
      servedTotal: 3,
      lampOn: true,
      helper: { id: 'u1', username: 'PenontonSetiaBanget123' },
    });
    assert.equal(m3.litCount, 3);
    assert.equal(m3.celebrating, false);
    for (let i = 0; i < 5; i++) {
      const mat = life.bulbs[i].material as T.MeshBasicMaterial;
      if (i < 3) {
        assert.equal(mat.color.getHex(), 0xffe066);
        assert.ok(Math.abs(life.bulbs[i].scale.x - 1.12) < 1e-6);
      } else {
        assert.equal(mat.color.getHex(), 0xd9822b);
        assert.ok(Math.abs(life.bulbs[i].scale.x - 0.95) < 1e-6);
      }
    }
    assert.equal(life.helperGroup.visible, true);
    assert.equal(appended[0].hidden, false);
    assert.equal(appended[0].textContent, 'PenontonSetiaB bantu kipas!');

    // 5 served -> all 5 celebrating bright gold
    const m5 = life.update({ servedTotal: 5 });
    assert.equal(m5.litCount, 5);
    assert.equal(m5.celebrating, true);
    for (const b of life.bulbs) {
      assert.equal((b.material as T.MeshBasicMaterial).color.getHex(), 0xfff7ae);
      assert.ok(Math.abs(b.scale.x - 1.28) < 1e-6);
    }
    assert.equal(life.helperGroup.visible, false);
    assert.equal(appended[0].hidden, true);

    // Re-enable helper and test deterministic step + pause freeze
    life.update({
      servedTotal: 5,
      helper: { id: 'u2', username: 'Budi' },
    });
    const cam = new T.PerspectiveCamera(50, 1, 0.1, 100);
    cam.position.set(0, 4, 12);
    cam.lookAt(0, 1, 0);
    cam.updateMatrixWorld();

    life.step(0.1, 1.5, { windy: true, cheering: true, view: cam });
    const tailRot = life.cat.tail.rotation.z;
    const catY = life.cat.group.position.y;
    const bulb0X = life.bulbs[0].position.x;
    const bulb0Scale = life.bulbs[0].scale.x;
    const handY = life.helperRig.rightHand.position.y;
    const handRotX = life.helperRig.rightHand.rotation.x;
    const bodyY = life.helperRig.group.position.y;

    assert.notEqual(tailRot, 0);
    assert.ok(catY > 0);
    assert.notEqual(bulb0X, -2.4);
    assert.notEqual(handRotX, 0);
    assert.ok(appended[0].style.left?.endsWith('%'));
    assert.ok(appended[0].style.top?.endsWith('%'));
    assert.equal(life.cat.eyes.scale.y, 1);

    // Pause freeze: advance = 0 at identical time = 1.5 keeps all transforms identical
    life.step(0, 1.5, { windy: true, cheering: true, view: cam });
    assert.equal(life.cat.tail.rotation.z, tailRot);
    assert.equal(life.cat.group.position.y, catY);
    assert.equal(life.bulbs[0].position.x, bulb0X);
    assert.equal(life.bulbs[0].scale.x, bulb0Scale);
    assert.equal(life.helperRig.rightHand.position.y, handY);
    assert.equal(life.helperRig.rightHand.rotation.x, handRotX);
    assert.equal(life.helperRig.group.position.y, bodyY);

    // Blink window (time % 4.3 < 0.14) and calm state reset
    life.step(0.1, 4.35, { windy: false, cheering: false });
    assert.equal(life.cat.eyes.scale.y, 0.12);
    assert.equal(life.bulbs[0].position.x, -2.4);
    assert.equal(life.cat.group.position.y, 0);

    // Clean disposal
    life.dispose();
    assert.equal(scene.children.includes(life.root), false);
    assert.equal(appended[0].removed, true);
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = prevDoc;
    }
  }
});
