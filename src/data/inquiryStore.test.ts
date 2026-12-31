import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveWindowTo2DTarget, validateProjectInquiry } from './inquiryStore.ts';
import { STUDIO_TOOLBOX_ITEMS } from './toolboxData.ts';

test('resolveWindowTo2DTarget routes central main window and all 4 side windows to exact 2D sections', () => {
  assert.deepEqual(resolveWindowTo2DTarget('main'), {
    target: 'overview',
    filter: 'all',
    scrollAnchor: 'portfolio-top',
  });
  assert.deepEqual(resolveWindowTo2DTarget('design'), {
    target: 'graphic',
    filter: 'graphic',
    scrollAnchor: 'portfolio-gallery',
  });
  assert.deepEqual(resolveWindowTo2DTarget('engineering'), {
    target: 'developing',
    filter: 'developing',
    scrollAnchor: 'portfolio-gallery',
  });
  assert.deepEqual(resolveWindowTo2DTarget('video'), {
    target: 'video',
    filter: 'video',
    scrollAnchor: 'portfolio-gallery',
  });
  assert.deepEqual(resolveWindowTo2DTarget('contact'), {
    target: 'contact',
    filter: 'all',
    scrollAnchor: 'portfolio-inquiry',
  });
});

test('validateProjectInquiry accepts valid email or Telegram handle and rejects incomplete briefs', () => {
  const invalid = validateProjectInquiry({
    name: 'A',
    contact: 'not-valid',
    service: 'Graphic Design',
    budget: '$2k – $5k',
    timeline: '2–4 Weeks',
    summary: 'Hi',
    details: 'Too short',
    sendPricingGuide: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.summary);
  assert.ok(invalid.errors.details);

  const validEmail = validateProjectInquiry({
    name: 'Elena Vance',
    contact: 'elena@atelier.co',
    service: 'Brand Identity & Web',
    budget: '$5k – $10k',
    timeline: '1–2 Months',
    summary: 'Full rebrand and 3D website',
    details: 'We are launching a new luxury studio platform and need art direction plus React WebGL build.',
    sendPricingGuide: true,
  });
  assert.equal(validEmail.valid, true);
  assert.deepEqual(validEmail.errors, {});

  const validTelegram = validateProjectInquiry({
    name: 'Aria Kiani',
    contact: '@ariakiani',
    service: 'Video Editing',
    budget: '$1k – $2k',
    timeline: '1–2 Weeks',
    summary: 'Product launch trailer edit',
    details: 'Need a 90-second cinematic reveal edit with custom sound design and color grading.',
    sendPricingGuide: false,
  });
  assert.equal(validTelegram.valid, true);
});

test('STUDIO_TOOLBOX_ITEMS includes full Adobe suite plus Blender, FL Studio, 3ds Max, Roblox Studio, Unreal Engine, and Unity', () => {
  const ids = new Set(STUDIO_TOOLBOX_ITEMS.map((item) => item.id));
  const required = [
    'ps',
    'ai',
    'ae',
    'pr',
    'id',
    'lr',
    'au',
    'xd',
    'st',
    'blender',
    'flstudio',
    '3dsmax',
    'roblox',
    'unreal',
    'unity',
  ];
  for (const id of required) {
    assert.ok(ids.has(id), `Expected toolbox to contain ${id}`);
  }
});
