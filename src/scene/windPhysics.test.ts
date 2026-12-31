import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePointToRay,
  sampleAmbientWind,
  stepLeafParticle,
  type CursorWindField,
  type LeafState,
} from './windPhysics';

const ANCHORS = [
  { x: -3.2, y: 7.4, z: -5.2 },
  { x: -1.4, y: 6.8, z: -4.1 },
];

const BOUNDS = {
  minX: -6.0,
  maxX: 6.0,
  minZ: -9.0,
  maxZ: 6.0,
  floorY: 0.03,
};

function makeLeaf(x: number, y: number, z: number): LeafState {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: -0.2,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    phase: 1.2,
    scale: 1,
    flutterAmp: 0.35,
    groundTimer: 0,
    settled: false,
    spawnIdx: 0,
  };
}

test('sampleAmbientWind returns smooth gentle breeze vectors', () => {
  const w1 = sampleAmbientWind(0, 4, -3, 0);
  const w2 = sampleAmbientWind(0, 4, -3, 1.5);
  assert.ok(Math.hypot(w1.x, w1.y, w1.z) < 1.2, 'ambient breeze stays gentle');
  assert.ok(Math.abs(w1.x - w2.x) > 0.001 || Math.abs(w1.z - w2.z) > 0.001, 'breeze varies over time');
});

test('computePointToRay measures perpendicular distance to cursor ray accurately', () => {
  const hit = computePointToRay(
    1.5,
    3.0,
    -4.0,
    { x: 0, y: 3.0, z: 6.0 },
    { x: 0, y: 0, z: -1 }
  );
  assert.ok(Math.abs(hit.dist - 1.5) < 1e-6);
  assert.ok(Math.abs(hit.alongRay - 10.0) < 1e-6);
});

test('cursor wind force-field deflects nearby falling leaf while ignoring distant leaf', () => {
  const nearLeaf = makeLeaf(0.3, 3.5, -2.0);
  const farLeaf = makeLeaf(4.8, 3.5, -2.0);

  const cursorField: CursorWindField = {
    active: true,
    rayOrigin: { x: 0, y: 3.5, z: 6.0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 3.5, y: 1.2, z: 0 },
    radius: 2.0,
    strength: 1.8,
  };

  const nearHit = stepLeafParticle(nearLeaf, 0.05, 1.0, cursorField, ANCHORS, BOUNDS);
  const farHit = stepLeafParticle(farLeaf, 0.05, 1.0, cursorField, ANCHORS, BOUNDS);

  assert.equal(nearHit, true, 'nearby leaf must feel the cursor force-field');
  assert.equal(farHit, false, 'distant leaf outside radius must not be hit by cursor force-field');
  assert.ok(nearLeaf.vx > farLeaf.vx + 0.4, 'cursor gust must accelerate nearby leaf strongly in +X');
});

test('cursor gust lifts a settled leaf off the floor back into motion', () => {
  const floorLeaf = makeLeaf(0.1, BOUNDS.floorY, -2.0);
  floorLeaf.settled = true;

  const cursorField: CursorWindField = {
    active: true,
    rayOrigin: { x: 0, y: 1.5, z: 4.0 },
    rayDir: { x: 0, y: -0.24, z: -0.97 },
    gustVel: { x: -2.8, y: 0.6, z: 0 },
    radius: 2.2,
    strength: 1.8,
  };

  const affected = stepLeafParticle(floorLeaf, 0.05, 2.0, cursorField, ANCHORS, BOUNDS);
  assert.equal(affected, true);
  assert.equal(floorLeaf.settled, false, 'strong cursor gust should lift settled leaf off the stone floor');
  assert.ok(floorLeaf.vy > 0.2, 'lifted leaf should gain upward velocity');
});

test('computeVineWindTarget deflects hanging vine under nearby cursor wind gust', async () => {
  const { computeVineWindTarget } = await import('./windPhysics');
  const calmField: CursorWindField = {
    active: false,
    rayOrigin: { x: 0, y: 5, z: 5 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 0, y: 0, z: 0 },
    radius: 2.0,
    strength: 1.5,
  };
  const gustField: CursorWindField = {
    active: true,
    rayOrigin: { x: 0, y: 6.0, z: 5.0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 4.0, y: 0, z: 0 },
    radius: 2.2,
    strength: 1.8,
  };

  const calm = computeVineWindTarget(0.2, 7.0, -3.0, 2.0, 0.5, 1.2, calmField);
  const gust = computeVineWindTarget(0.2, 7.0, -3.0, 2.0, 0.5, 1.2, gustField);

  assert.equal(calm.cursorHit, false);
  assert.equal(gust.cursorHit, true);
  assert.ok(Math.abs(gust.targetRotZ - calm.targetRotZ) > 0.2, 'cursor gust must swing vine strongly');
});

test('stepDustMotesWithWind swirls nearby dust motes along cursor force-field', async () => {
  const { stepDustMotesWithWind } = await import('./windPhysics');
  const pos = new Float32Array([0.1, 3.0, -2.0, 5.2, 3.0, -2.0]);
  const vel = new Float32Array([0, 0, 0, 0, 0, 0]);
  const field: CursorWindField = {
    active: true,
    rayOrigin: { x: 0, y: 3.0, z: 6.0 },
    rayDir: { x: 0, y: 0, z: -1 },
    gustVel: { x: 3.5, y: 0.8, z: 0 },
    radius: 2.0,
    strength: 1.6,
  };

  const count = stepDustMotesWithWind(pos, vel, 0.05, 1.0, field, {
    minX: -6,
    maxX: 6,
    minY: 0.5,
    maxY: 8.5,
    minZ: -9,
    maxZ: 6,
  });

  assert.equal(count, 1, 'only the mote inside the cursor wind tube should be swirled');
  assert.ok(vel[0] > vel[3] + 0.3, 'near dust mote must gain velocity in cursor swipe direction');
});

