import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cursorToSunDirection,
  isInsideWindowArch,
  intersectRayWithWindow,
  computeChromaticDispersion,
  dampValue,
  type WindowAperture,
} from './optics';

test('cursorToSunDirection produces normalized vector pointing behind sanctuary wall', () => {
  const center = cursorToSunDirection(0, 0);
  const len = Math.hypot(center.dir.x, center.dir.y, center.dir.z);
  assert.ok(Math.abs(len - 1) < 1e-6, 'sun direction must be unit length');
  assert.ok(center.dir.z < 0, 'sun must originate behind the -Z sanctuary wall');
  assert.ok(center.dir.y > 0, 'sun must be above the horizon');
  assert.equal(center.azimuthDeg, 0);
});

test('cursorToSunDirection shifts azimuth left/right and elevation low/high', () => {
  const left = cursorToSunDirection(-1, -1);
  const right = cursorToSunDirection(1, 1);
  assert.ok(left.dir.x < 0, 'left cursor places sun toward -X');
  assert.ok(right.dir.x > 0, 'right cursor places sun toward +X');
  assert.ok(right.dir.y > left.dir.y, 'higher cursor increases sun elevation');
  assert.ok(right.elevationDeg > left.elevationDeg);
});

test('isInsideWindowArch masks Gothic pointed arch apex and shoulders accurately', () => {
  // Lower rectangular lancet body is inside
  assert.equal(isInsideWindowArch(0.1, 0.2, 'gothic'), true);
  assert.equal(isInsideWindowArch(0.9, 0.5, 'gothic'), true);
  // Center apex is inside
  assert.equal(isInsideWindowArch(0.5, 0.96, 'gothic'), true);
  // Extreme top corners outside pointed arch shoulders are excluded
  assert.equal(isInsideWindowArch(0.05, 0.95, 'gothic'), false);
  assert.equal(isInsideWindowArch(0.95, 0.95, 'gothic'), false);
  // Out-of-bounds excluded
  assert.equal(isInsideWindowArch(-0.1, 0.5, 'gothic'), false);
  assert.equal(isInsideWindowArch(0.5, 1.05, 'gothic'), false);
});

test('intersectRayWithWindow projects back stained-glass window onto dark floor', () => {
  const backWindow: WindowAperture = {
    id: 'back-cathedral',
    center: { x: 0, y: 4.5, z: -8 },
    outwardNormal: { x: 0, y: 0, z: -1 },
    right: { x: 1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    width: 4.8,
    height: 7.4,
    archStyle: 'gothic',
  };

  // Sun coming from behind back wall at 34 deg elevation
  const { dir: sunDir } = cursorToSunDirection(0, 0);

  // Floor point directly in front of the window should receive projected stained glass light
  const floorHit = intersectRayWithWindow({ x: 0, y: 0, z: -1.5 }, sunDir, backWindow);
  assert.equal(floorHit.hit, true);
  assert.ok(floorHit.t > 0);
  assert.ok(Math.abs(floorHit.u - 0.5) < 0.05, 'center floor point maps to u ~ 0.5');
  assert.ok(floorHit.v > 0.1 && floorHit.v < 0.9, 'floor point maps into window height');

  // Floor point far outside the window width misses
  const floorMiss = intersectRayWithWindow({ x: 12, y: 0, z: -1.5 }, sunDir, backWindow);
  assert.equal(floorMiss.hit, false);
});

test('computeChromaticDispersion bends blue light more sharply toward normal than red', () => {
  const incident = { x: 0.6, y: -0.3, z: 0.74 };
  const normal = { x: 0, y: 0, z: -1 };
  const { red, blue, spreadRad } = computeChromaticDispersion(incident, normal);

  assert.ok(spreadRad > 0.001, 'chromatic dispersion must separate red and blue rays');
  // Higher IOR (blue) bends closer to the normal (-Z -> larger +Z component after refraction)
  assert.ok(Math.abs(blue.z) > Math.abs(red.z), 'blue light refracts closer to normal than red');
});

test('dampValue approaches target monotonically without overshooting', () => {
  let v = 0;
  for (let i = 0; i < 60; i++) {
    v = dampValue(v, 10, 6, 1 / 60);
    assert.ok(v >= 0 && v <= 10);
  }
  assert.ok(v > 9.9, 'should converge close to target after 1s');
});
