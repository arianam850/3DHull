import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStoneLetterPose,
  getWindowFocusConfig,
  PORTFOLIO_WINDOW_ORDER,
  rigIndexToWindowId,
  windowIdToChamber,
} from './windowFocus';
import { dot3, normalize3, sub3 } from './optics';

test('all 4 portfolio windows define exact straight-on front camera views', () => {
  assert.deepEqual(PORTFOLIO_WINDOW_ORDER, ['design', 'engineering', 'video', 'contact']);
  assert.equal(getWindowFocusConfig('engineering').stoneTitle, 'DEVELOPING');
  assert.equal(windowIdToChamber('design'), 'corridor');
  assert.equal(windowIdToChamber('engineering'), 'library');
  assert.equal(windowIdToChamber('video'), 'mirror');
  assert.equal(windowIdToChamber('contact'), null);

  for (const id of PORTFOLIO_WINDOW_ORDER) {
    const cfg = getWindowFocusConfig(id);
    // Vector from window center to camera position must point straight along inwardNormal
    const toCam = normalize3(sub3(cfg.cameraPos, cfg.windowCenter));
    const alignment = dot3(toCam, cfg.inwardNormal);
    assert.ok(alignment > 0.999, `${id} camera should face window straight-on (dot=${alignment})`);

    // Z must match window center Z exactly so the view has zero oblique horizontal skew
    assert.equal(cfg.cameraPos.z, cfg.windowCenter.z, `${id} camera Z must align with window Z`);
    assert.equal(cfg.cameraLookAt.x, cfg.windowCenter.x);
    assert.equal(cfg.cameraLookAt.z, cfg.windowCenter.z);

    // Stone anchor sits cleanly in front of the window inside the chamber
    const toStone = sub3(cfg.stoneAnchor, cfg.windowCenter);
    assert.ok(
      dot3(toStone, cfg.inwardNormal) > 1.0,
      `${id} 3D stone title must sit forward of the window frame`
    );
  }
});

test('rigIndexToWindowId maps all 4 side windows accurately and ignores back window 0', () => {
  assert.equal(rigIndexToWindowId(0), null);
  assert.equal(rigIndexToWindowId(1), 'design');
  assert.equal(rigIndexToWindowId(2), 'engineering');
  assert.equal(rigIndexToWindowId(3), 'video');
  assert.equal(rigIndexToWindowId(4), 'contact');
});

test('computeStoneLetterPose staggers 3D stone letters and settles cleanly at rest', () => {
  const hidden = computeStoneLetterPose(0, 11, 0);
  assert.equal(hidden.visible, false);

  const midFirst = computeStoneLetterPose(0, 11, 0.45);
  const midLast = computeStoneLetterPose(10, 11, 0.45);
  assert.equal(midFirst.visible, true);
  assert.ok(
    midFirst.progress > midLast.progress,
    'earlier letters should lead later letters in the staggered stone reveal'
  );

  const settled = computeStoneLetterPose(10, 11, 1.8);
  assert.equal(settled.visible, true);
  assert.equal(settled.progress, 1);
  assert.ok(Math.abs(settled.offsetY) < 1e-6);
  assert.ok(Math.abs(settled.offsetZ) < 1e-6);
  assert.ok(Math.abs(settled.rotX) < 1e-6);
  assert.ok(Math.abs(settled.scale - 1) < 1e-6);
});
