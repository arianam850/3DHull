import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBannerClothState,
  stepBannerCloth,
  triggerBannerClickWave,
} from './bannerPhysics';
import type { CursorWindField } from './windPhysics';

test('top banner row stays pinned to wrought-iron rod while bottom hem waves in breeze', () => {
  const cols = 8;
  const rows = 12;
  const cloth = createBannerClothState(cols, rows, 1.3, 3.0, { x: 4.1, y: 7.4, z: -9.3 });
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3);

  const calmField: CursorWindField = {
    active: false,
    rayOrigin: { x: 0, y: 3, z: 6 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 0, y: 0, z: 0 },
    radius: 2.0,
    strength: 1.5,
  };

  for (let i = 0; i < 20; i++) {
    stepBannerCloth(cloth, positions, 0.03, i * 0.03, calmField);
  }

  // Row 0 vertices stay strictly at y = 0, z = 0
  for (let c = 0; c <= cols; c++) {
    assert.equal(positions[c * 3 + 1], 0);
    assert.equal(positions[c * 3 + 2], 0);
  }

  // Bottom hem moves forward in ambient breeze without clipping into wall
  const bottomCenterIdx = rows * (cols + 1) + Math.floor(cols / 2);
  assert.ok(positions[bottomCenterIdx * 3 + 2] > 0.01, 'bottom hem should billow softly outward in breeze');
});

test('mouse cursor wind force-field billows and deflects banner cloth strongly when near', () => {
  const cols = 8;
  const rows = 12;
  const clothCalm = createBannerClothState(cols, rows, 1.3, 3.0, { x: 4.1, y: 7.4, z: -9.3 });
  const clothGust = createBannerClothState(cols, rows, 1.3, 3.0, { x: 4.1, y: 7.4, z: -9.3 });
  const posCalm = new Float32Array((cols + 1) * (rows + 1) * 3);
  const posGust = new Float32Array((cols + 1) * (rows + 1) * 3);

  const calmField: CursorWindField = {
    active: false,
    rayOrigin: { x: 4.1, y: 5.2, z: 5.0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 0, y: 0, z: 0 },
    radius: 2.2,
    strength: 1.6,
  };

  const gustField: CursorWindField = {
    active: true,
    rayOrigin: { x: 4.1, y: 5.2, z: 5.0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 4.5, y: 0.6, z: 0.8 },
    radius: 2.2,
    strength: 1.6,
  };

  let resCalm = { maxWindDisplacement: 0, cursorAffected: false };
  let resGust = { maxWindDisplacement: 0, cursorAffected: false };
  for (let i = 0; i < 15; i++) {
    resCalm = stepBannerCloth(clothCalm, posCalm, 0.03, i * 0.03, calmField);
    resGust = stepBannerCloth(clothGust, posGust, 0.03, i * 0.03, gustField);
  }

  assert.equal(resCalm.cursorAffected, false);
  assert.equal(resGust.cursorAffected, true);
  assert.ok(
    resGust.maxWindDisplacement > resCalm.maxWindDisplacement + 0.12,
    'cursor wind gust must create visibly stronger cloth billowing'
  );
});

test('triggerBannerClickWave imparts an elastic ripple that decays smoothly', () => {
  const cloth = createBannerClothState(6, 8, 1.3, 3.0, { x: 4.1, y: 7.4, z: -9.3 });
  const pos = new Float32Array(7 * 9 * 3);
  const calmField: CursorWindField = {
    active: false,
    rayOrigin: { x: 0, y: 0, z: 0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 0, y: 0, z: 0 },
    radius: 2,
    strength: 1,
  };
  triggerBannerClickWave(cloth);
  assert.equal(cloth.clickRipple, 1.0);
  stepBannerCloth(cloth, pos, 0.1, 0.1, calmField);
  assert.ok(cloth.clickRipple < 1.0 && cloth.clickRipple > 0.5);
});
