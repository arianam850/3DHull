import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCorridorWalk,
  computeChamberCameraPose,
  computeCorridorLayout,
  computePageCurlVertex,
} from './undergroundMath';

test('corridor layout dynamically extends depth and frame slots when owner adds works', () => {
  const layout4 = computeCorridorLayout(4);
  const layout8 = computeCorridorLayout(8);

  assert.equal(layout4.slots.length, 4);
  assert.equal(layout8.slots.length, 8);
  assert.ok(layout8.maxWalkDistance > layout4.maxWalkDistance, 'adding works must extend corridor');
  assert.ok(layout8.terminusZ < layout4.terminusZ, 'terminus wall moves deeper as frames grow');

  // Alternate left (-1) and right (+1) walls
  assert.equal(layout4.slots[0].side, -1);
  assert.equal(layout4.slots[1].side, 1);
  assert.equal(layout4.slots[2].side, -1);
  assert.equal(layout4.slots[3].side, 1);

  // Visitor cannot walk beyond terminus boundary
  assert.equal(clampCorridorWalk(999, 4), layout4.maxWalkDistance);
  assert.equal(clampCorridorWalk(-50, 4), 0);
});

test('3D parchment page curl stays anchored at spine and arches smoothly from right to left', () => {
  const w = 1.1;
  const h = 1.5;

  // Spine edge (u = 0) remains pinned at x = 0, y = 0 at every flip stage
  for (const prog of [0, 0.25, 0.5, 0.75, 1]) {
    const spine = computePageCurlVertex(0, 0.5, w, h, prog);
    assert.ok(Math.abs(spine.x) < 1e-6);
    assert.ok(Math.abs(spine.y) < 1e-6);
  }

  // At progress 0, outer right edge rests on +x
  const startOuter = computePageCurlVertex(1, 0.5, w, h, 0);
  assert.ok(startOuter.x > w * 0.99);

  // At mid-turn (progress 0.5), page lifts dramatically upward off the book surface with paper bow
  const midCenter = computePageCurlVertex(0.5, 0.5, w, h, 0.5);
  assert.ok(midCenter.y > 0.45, `expected strong paper arch lift, got y=${midCenter.y}`);

  // At progress 1, outer edge rests flat on -x (left page)
  const endOuter = computePageCurlVertex(1, 0.5, w, h, 1);
  assert.ok(endOuter.x < -w * 0.99);
});

test('bedchamber mirror camera smoothly sweeps from room view to straight-on mirror focus', () => {
  const start = computeChamberCameraPose('mirror', {
    corridorWalkDist: 0,
    corridorFocusedFrameIndex: null,
    corridorItemCount: 4,
    mirrorIntroProgress: 0,
  });
  const end = computeChamberCameraPose('mirror', {
    corridorWalkDist: 0,
    corridorFocusedFrameIndex: null,
    corridorItemCount: 4,
    mirrorIntroProgress: 1,
  });

  assert.ok(end.position.z < start.position.z, 'camera should glide forward toward mirror');
  assert.ok(Math.abs(end.position.x - end.lookAt.x) < 1e-5, 'final mirror focus must be straight-on');
  assert.ok(end.fov < start.fov, 'camera should tighten framing slightly on Magic Mirror');
});
