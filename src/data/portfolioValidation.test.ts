import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PORTFOLIO_DATA,
  addDevelopingItem,
  addGraphicItem,
  addVideoItem,
  parseVideoSource,
  removeGraphicItem,
  validateDevelopingInput,
  validateGraphicInput,
  validateVideoInput,
} from './portfolioValidation';

test('validators reject blank titles and overly short descriptions', () => {
  const gBad = validateGraphicInput({ title: ' ', description: 'short' });
  assert.equal(gBad.valid, false);
  assert.ok(gBad.errors.title);
  assert.ok(gBad.errors.description);

  const dGood = validateDevelopingInput({
    title: 'WebGL Fluid Core',
    description: 'Interactive real-time shader simulation for spatial storytelling.',
  });
  assert.equal(dGood.valid, true);

  const vBad = validateVideoInput({ title: 'A', description: 'Too short' });
  assert.equal(vBad.valid, false);
});

test('parseVideoSource detects YouTube, Vimeo, native MP4, and procedural fallback', () => {
  const yt = parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'embed');
  assert.equal(yt.src, 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1');

  const vimeo = parseVideoSource('https://vimeo.com/76979871');
  assert.equal(vimeo.kind, 'embed');
  assert.equal(vimeo.src, 'https://player.vimeo.com/video/76979871');

  const native = parseVideoSource('https://cdn.example.com/reel.mp4');
  assert.equal(native.kind, 'native');

  const proc = parseVideoSource('');
  assert.equal(proc.kind, 'procedural');
});

test('CRUD helpers immutably add and remove portfolio entries across all 3 chambers', () => {
  const afterG = addGraphicItem(INITIAL_PORTFOLIO_DATA, {
    id: 'gfx-new',
    title: 'New Crest',
    subtitle: 'Heraldry',
    year: '2026',
    category: 'Identity',
    description: 'Custom medieval golden emblem.',
    accentColor: '#e6b85c',
  });
  assert.equal(afterG.graphic.length, INITIAL_PORTFOLIO_DATA.graphic.length + 1);
  assert.equal(removeGraphicItem(afterG, 'gfx-new').graphic.length, INITIAL_PORTFOLIO_DATA.graphic.length);

  const afterD = addDevelopingItem(INITIAL_PORTFOLIO_DATA, {
    id: 'dev-new',
    title: 'New System',
    role: 'Developer',
    year: '2026',
    stack: ['TS'],
    description: 'Custom full-stack web engineering project.',
  });
  assert.equal(afterD.developing.length, INITIAL_PORTFOLIO_DATA.developing.length + 1);

  const afterV = addVideoItem(INITIAL_PORTFOLIO_DATA, {
    id: 'vid-new',
    title: 'New Reel',
    client: 'Studio',
    year: '2026',
    duration: '00:30',
    role: 'Editor',
    description: 'Atmospheric commercial montage cut.',
    accentColor: '#e6b85c',
  });
  assert.equal(afterV.video.length, INITIAL_PORTFOLIO_DATA.video.length + 1);
});
